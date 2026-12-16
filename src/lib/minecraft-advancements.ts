import { readFile, stat } from "fs/promises";
import path from "path";
import {
  advancementIconUrl,
  advancementMeta,
  isTechnicalAdvancement,
} from "@/lib/advancement-meta";
import { datapackMetaFor, categoryHintForId } from "@/lib/datapack-advancement-meta";
import {
  getAdvancementsDir,
  mcNickByUuid,
  uuidByMcNick,
} from "@/lib/minecraft-paths";
import { uuidByDiscordId } from "@/lib/spsolards-db";

export type PlayerAdvancement = {
  id: string;
  title: string;
  description?: string;
  category: string;
  iconUrl: string;
  doneAt?: string;
};

export type AdvancementsSummary = {
  total: number;
  byCategory: Record<string, number>;
  items: PlayerAdvancement[];
  source: "server" | "snapshot" | "empty" | "unavailable";
};

type RawAdv = {
  criteria?: Record<string, string>;
  done?: boolean;
};

function pickDoneAt(raw: RawAdv): string | undefined {
  if (!raw.criteria) return undefined;
  const times = Object.values(raw.criteria);
  if (!times.length) return undefined;
  return times.sort().at(-1);
}

async function resolveMeta(id: string) {
  const fromPack = await datapackMetaFor(id);
  if (fromPack) return fromPack;
  const base = advancementMeta(id);
  const hint = categoryHintForId(id);
  if (hint) return { ...base, category: hint };
  return base;
}

type RawRecords = Record<string, RawAdv>;

type RemotePlayer = {
  uuid: string;
  mcNick: string | null;
  records: RawRecords | null;
};

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function emptySummary(source: "empty" | "unavailable"): AdvancementsSummary {
  return { total: 0, byCategory: {}, items: [], source };
}

async function remotePlayer(
  kind: "nick" | "uuid" | "discord",
  value: string,
): Promise<RemotePlayer | "missing" | null> {
  const base = process.env.MINECRAFT_ADVANCEMENTS_URL?.trim();
  const token = process.env.MINECRAFT_ADVANCEMENTS_TOKEN?.trim();
  if (!base || !token) return null;

  try {
    const url = new URL(`${base.replace(/\/+$/, "")}/advancements/${kind}/${encodeURIComponent(value)}`);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "127.0.0.1")) {
      return null;
    }
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    });
    if (response.status === 404) return "missing";
    if (!response.ok) return null;

    const player = (await response.json()) as RemotePlayer;
    if (!UUID_PATTERN.test(player?.uuid) ||
        (player.mcNick !== null && typeof player.mcNick !== "string") ||
        (player.records !== null && (typeof player.records !== "object" || Array.isArray(player.records)))) {
      return null;
    }
    return player;
  } catch {
    return null;
  }
}

async function summarize(data: RawRecords | null): Promise<AdvancementsSummary> {
  if (!data) return emptySummary("empty");
  const items: PlayerAdvancement[] = [];
  for (const [id, raw] of Object.entries(data)) {
    if (raw?.done !== true) continue;
    if (isTechnicalAdvancement(id)) continue;
    const meta = await resolveMeta(id);
    items.push({
      id,
      title: meta.title,
      description: meta.description,
      category: meta.category,
      iconUrl: advancementIconUrl(meta.icon),
      doneAt: pickDoneAt(raw),
    });
  }

  items.sort((a, b) => {
    const ca = a.category.localeCompare(b.category, "ru");
    if (ca !== 0) return ca;
    return a.title.localeCompare(b.title, "ru");
  });

  const byCategory: Record<string, number> = {};
  for (const a of items) {
    byCategory[a.category] = (byCategory[a.category] ?? 0) + 1;
  }

  return {
    total: items.length,
    byCategory,
    items,
    source: "server",
  };
}

export async function loadPlayerAdvancementsByUuid(uuid: string): Promise<AdvancementsSummary> {
  if (!UUID_PATTERN.test(uuid)) return emptySummary("empty");
  const dir = getAdvancementsDir();
  if (dir) {
    try {
      const data = JSON.parse(await readFile(path.join(dir, `${uuid.toLowerCase()}.json`), "utf8")) as RawRecords;
      return summarize(data);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        const directory = await stat(dir).catch(() => null);
        if (directory?.isDirectory()) return emptySummary("empty");
      }
    }
  }
  const remote = await remotePlayer("uuid", uuid);
  if (!remote) return emptySummary("unavailable");
  if (remote === "missing") return emptySummary("empty");
  return summarize(remote.records);
}

async function fetchPublicSnapshot(nick: string): Promise<AdvancementsSummary> {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) return emptySummary("empty");
  try {
    const response = await fetch(
      "https://raw.githubusercontent.com/Steepinn/solarmc-site/site-world-data/achievements.json",
      { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) },
    );
    if (!response.ok) return emptySummary("unavailable");
    const catalog = await response.json();
    const ids = catalog?.players?.[nick.toLowerCase()];
    if (!Array.isArray(ids)) return emptySummary("empty");
    const validIds = ids.filter((id): id is string => typeof id === "string" && /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id));
    const data = Object.fromEntries(validIds.map((id) => [id, { done: true }]));
    return { ...await summarize(data), source: "snapshot" };
  } catch {
    return emptySummary("unavailable");
  }
}

export async function loadPlayerAdvancementsByMcNick(nick: string) {
  const uuid = await uuidByMcNick(nick);
  if (uuid) {
    const summary = await loadPlayerAdvancementsByUuid(uuid);
    return { ...summary, uuid, mcNick: (await mcNickByUuid(uuid)) ?? nick };
  }
  const remote = await remotePlayer("nick", nick);
  if (!remote) {
    const catalog = await fetchPublicSnapshot(nick);
    return { ...catalog, uuid: null, mcNick: nick };
  }
  if (remote === "missing") {
    return { ...emptySummary("empty"), uuid: null, mcNick: nick };
  }
  return { ...await summarize(remote.records), uuid: remote.uuid, mcNick: remote.mcNick ?? nick };
}

export async function loadPlayerAdvancementsByDiscordId(discordId: string) {
  const uuid = await uuidByDiscordId(discordId);
  if (uuid) {
    const summary = await loadPlayerAdvancementsByUuid(uuid);
    return { ...summary, uuid, mcNick: await mcNickByUuid(uuid) };
  }
  const remote = await remotePlayer("discord", discordId);
  if (!remote || remote === "missing") {
    return { ...emptySummary(remote === "missing" ? "empty" : "unavailable"), uuid: null, mcNick: null };
  }
  return { ...await summarize(remote.records), uuid: remote.uuid, mcNick: remote.mcNick };
}
