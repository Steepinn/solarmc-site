import { discordConfig } from "@/lib/bot-config";
import { nextApplicationTicketNumber } from "@/lib/ticket-counter";
import {
  isAdminRequestChannel,
  isPassApplicationEmbedTitle,
  isPassTicketChannelName,
  parsePassTicketNumber,
  PASS_TICKET_PREFIX,
} from "@/lib/pass-applications";
import { allRoleIds, roleIdsFromKeys } from "@/lib/roles";
import type { ProjectRoleKey } from "@/lib/roles";
import { supportCategoryLabels } from "./support-labels";
import type { Application, ApplicationStatus, SupportMessage, SupportTicket } from "./types";
import {
  COMPONENTS_V2, supportAvatar, supportReplyCard, supportReplyPreview, supportStatusCard,
  supportTicketCard, type SupportTicketCardInput,
} from "./support-card";

const DISCORD_API = "https://discord.com/api/v10";

const PERM_VIEW = 1024;
const PERM_SEND = 2048;
const PERM_HISTORY = 65536;
const PERM_ATTACH = 32768;
const PERM_EMBED = 16384;
const PERM_MANAGE_CH = 16;
const PERM_MANAGE_MSG = 8192;
const PERM_MANAGE_WEBHOOKS = 1 << 29;

function botHeaders() {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return null;
  return {
    Authorization: `Bot ${token}`,
    "Content-Type": "application/json",
  };
}

function allowBits(...bits: number[]) {
  return String(bits.reduce((a, b) => a | b, 0));
}

async function getBotUserId(headers: HeadersInit) {
  const res = await fetch(`${DISCORD_API}/users/@me`, { headers, cache: "no-store" });
  if (!res.ok) return null;
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function isGuildMember(discordId: string) {
  const headers = botHeaders();
  if (!headers) return false;
  const res = await fetch(
    `${DISCORD_API}/guilds/${discordConfig.guildId}/members/${discordId}`,
    { headers, cache: "no-store" },
  );
  return res.ok;
}

export async function notifyApplicationTicket(app: Application) {
  const headers = botHeaders();
  if (!headers) return null;

  const botId = await getBotUserId(headers);
  if (!botId) return null;

  const ticketNumber = await nextApplicationTicketNumber();
  const channelName = `${PASS_TICKET_PREFIX}${ticketNumber}`;

  // Игрока в канал не добавляем — переписка на сайте; вручную (+) при необходимости
  const staffAllow = allowBits(
    PERM_VIEW,
    PERM_SEND,
    PERM_HISTORY,
    PERM_ATTACH,
    PERM_EMBED,
  );
  const botAllow = allowBits(
    PERM_VIEW,
    PERM_SEND,
    PERM_HISTORY,
    PERM_ATTACH,
    PERM_EMBED,
    PERM_MANAGE_CH,
    PERM_MANAGE_MSG,
  );

  const channelRes = await fetch(
    `${DISCORD_API}/guilds/${discordConfig.guildId}/channels`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: channelName,
        type: 0,
        parent_id: discordConfig.applicationCategoryId,
        topic: `solarbot_applicant:${app.discordId}\nsolarsite_app:${app.id}`,
        permission_overwrites: [
          {
            id: discordConfig.guildId,
            type: 0,
            deny: allowBits(PERM_VIEW),
          },
          {
            id: discordConfig.staffRoleId,
            type: 0,
            allow: staffAllow,
          },
          {
            id: discordConfig.adminRoleId,
            type: 0,
            allow: staffAllow,
          },
          {
            id: botId,
            type: 1,
            allow: botAllow,
          },
        ],
      }),
    },
  );

  if (!channelRes.ok) return null;
  const channel = (await channelRes.json()) as { id: string; name: string };

  const avatarUrl = app.discordAvatar?.startsWith("http")
    ? app.discordAvatar
    : app.discordAvatar
      ? `https://cdn.discordapp.com/avatars/${app.discordId}/${app.discordAvatar}.png`
      : undefined;

  const siteBase =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.SITE_URL?.replace(/\/$/, "") ||
    "";
  const siteAppUrl = siteBase
    ? `${siteBase}/applications/${app.id}`
    : `/applications/${app.id}`;

  const embed = {
    title: "📋 Заявка на проходку (сайт)",
    color: 0xffe566,
    fields: [
      { name: "Ник Minecraft", value: app.mcNick.slice(0, 1024), inline: false },
      { name: "Имя", value: app.realName.slice(0, 1024), inline: false },
      { name: "Возраст", value: app.age.slice(0, 1024), inline: false },
      { name: "Прочитал правила", value: app.rulesRead.slice(0, 1024), inline: false },
      { name: "Часы (будни)", value: app.weekdayHours.slice(0, 1024), inline: false },
      { name: "Часы (выходные)", value: app.weekendHours.slice(0, 1024), inline: false },
      { name: "Хобби / спорт", value: app.hobby.slice(0, 1024), inline: false },
      { name: "Откуда узнал", value: app.source.slice(0, 1024), inline: false },
      { name: "Идея проекта", value: app.ideaKnown.slice(0, 1024), inline: false },
      ...(app.aboutSelf
        ? [{ name: "О себе", value: app.aboutSelf.slice(0, 1024), inline: false }]
        : []),
      ...(app.experience
        ? [{ name: "Опыт в Minecraft", value: app.experience.slice(0, 1024), inline: false }]
        : []),
      ...(app.plans
        ? [{ name: "Планы на сервере", value: app.plans.slice(0, 1024), inline: false }]
        : []),
      {
        name: "Discord",
        value: `<@${app.discordId}> (${app.discordUsername})`,
        inline: false,
      },
      {
        name: "Переписка",
        value: `[Чат на сайте](${siteAppUrl})\nИгрок **не** в канале — добавь вручную (+), если нужен диалог в Discord.`,
        inline: false,
      },
    ],
    thumbnail: avatarUrl ? { url: avatarUrl } : undefined,
    footer: { text: `ID: ${app.discordId} • Solar` },
    timestamp: app.createdAt,
  };

  const components = [
    {
      type: 1,
      components: [
        {
          type: 2,
          style: 3,
          label: "Одобрить",
          custom_id: `sapp_a:${channel.id}`,
          emoji: { name: "✅" },
        },
        {
          type: 2,
          style: 4,
          label: "Отказать",
          custom_id: `sapp_r:${channel.id}`,
          emoji: { name: "❌" },
        },
        {
          type: 2,
          style: 2,
          label: "Удалить заявку",
          custom_id: `sapp_d:${channel.id}`,
          emoji: { name: "🗑️" },
        },
      ],
    },
  ];

  const msgRes = await fetch(`${DISCORD_API}/channels/${channel.id}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      content: `<@&${discordConfig.staffRoleId}> новая заявка с сайта`,
      embeds: [embed],
      components,
      allowed_mentions: { roles: [discordConfig.staffRoleId] },
    }),
  });

  if (!msgRes.ok) return { channelId: channel.id, ticketNumber };

  const msg = (await msgRes.json()) as { id: string };

  await fetch(`${DISCORD_API}/channels/${channel.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      topic: `solarbot_applicant:${app.discordId}\nsolarbot_msg:${msg.id}\nsolarsite_app:${app.id}`,
    }),
  });

  await fetch(`${DISCORD_API}/channels/${channel.id}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      content:
        "💬 Сообщения с сайта появятся здесь. Одобрение/отказ — кнопками выше. Игрок в канал не добавлен — при необходимости добавь вручную (+).",
    }),
  });

  return { channelId: channel.id, ticketNumber };
}

export async function syncSiteRolesToDiscord(discordId: string, keys: ProjectRoleKey[]) {
  const roleIds = roleIdsFromKeys(keys);
  return setMemberRoles(discordId, roleIds);
}

function applyPassRoleFlags(roles: Set<string>, approved: boolean) {
  const stranger = discordConfig.strangerRoleId?.trim();
  if (approved) {
    roles.add(discordConfig.approvedRoleId);
    if (stranger) roles.delete(stranger);
  } else {
    roles.delete(discordConfig.approvedRoleId);
    if (stranger) roles.add(stranger);
  }
}

export async function setMemberWhitelist(discordId: string, approved: boolean) {
  const headers = botHeaders();
  if (!headers) return false;

  const memberRes = await fetch(
    `${DISCORD_API}/guilds/${discordConfig.guildId}/members/${discordId}`,
    { headers },
  );
  if (!memberRes.ok) return false;

  const member = (await memberRes.json()) as { roles: string[] };
  const roles = new Set(member.roles);

  applyPassRoleFlags(roles, approved);

  const patchRes = await fetch(
    `${DISCORD_API}/guilds/${discordConfig.guildId}/members/${discordId}`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ roles: [...roles] }),
    },
  );

  return patchRes.ok;
}

export async function setMemberRoles(discordId: string, roleIds: string[]) {
  const headers = botHeaders();
  if (!headers) return false;

  const memberRes = await fetch(
    `${DISCORD_API}/guilds/${discordConfig.guildId}/members/${discordId}`,
    { headers },
  );
  if (!memberRes.ok) return false;

  const member = (await memberRes.json()) as { roles: string[] };
  const managed = new Set(roleIds);
  const keep = member.roles.filter((r) => !allRoleIds().includes(r));
  const patchRes = await fetch(
    `${DISCORD_API}/guilds/${discordConfig.guildId}/members/${discordId}`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ roles: [...new Set([...keep, ...managed])] }),
    },
  );
  return patchRes.ok;
}


export function parseEmbedToApplication(
  embed: {
    title?: string;
    fields?: { name: string; value: string }[];
    timestamp?: string;
  },
  channel: {
    id: string;
    name: string;
    topic?: string | null;
  },
  status: ApplicationStatus = "pending",
): Application | null {
  if (isAdminRequestChannel(channel)) return null;
  if (!isPassApplicationEmbedTitle(embed.title)) return null;

  const fields = embed.fields ?? [];
  const get = (name: string) =>
    fields.find((f) => f.name.toLowerCase().includes(name.toLowerCase()))
      ?.value ?? "—";

  const discordField = get("discord");
  const discordIdMatch =
    channel.topic?.match(/solarbot_applicant:(\d+)/) ??
    discordField.match(/<@!?(\d+)>/);

  const discordId = discordIdMatch?.[1];
  if (!discordId) return null;

  const mcNick = get("ник minecraft");
  if (!mcNick.trim() || mcNick === "—") return null;

  return {
    id: `discord-${channel.id}`,
    kind: "pass",
    ticketNumber: parsePassTicketNumber(channel.name),
    discordId,
    discordUsername: discordField.replace(/<@!?\d+>/g, "").trim() || "Игрок",
    mcNick,
    realName: get("имя"),
    age: get("возраст"),
    rulesRead: get("правила"),
    weekdayHours: get("будни"),
    weekendHours: get("выходные"),
    hobby: get("хобби"),
    source: get("узнал"),
    ideaKnown: get("идея"),
    aboutSelf: get("о себе") !== "—" ? get("о себе") : undefined,
    experience: get("опыт") !== "—" ? get("опыт") : undefined,
    plans: get("планы") !== "—" ? get("планы") : undefined,
    status,
    sourceChannel: "discord",
    discordChannelId: channel.id,
    createdAt: embed.timestamp ?? new Date().toISOString(),
  };
}

export async function notifySupportTicket(ticket: SupportTicketCardInput): Promise<{ channelId: string } | null> {
  const headers = botHeaders();
  if (!headers) return null;

  const botId = await getBotUserId(headers);
  if (!botId) return null;

  const parentId =
    process.env.DISCORD_SUPPORT_CATEGORY_ID?.trim() ||
    discordConfig.supportCategoryId;

  const channelName = `web-support-${ticket.number}`;
  // Игрока в канал не добавляем — переписка на сайте; вручную (+) при необходимости
  const staffAllow = allowBits(
    PERM_VIEW,
    PERM_SEND,
    PERM_HISTORY,
    PERM_ATTACH,
    PERM_EMBED,
  );
  const botAllow = allowBits(
    PERM_VIEW,
    PERM_SEND,
    PERM_HISTORY,
    PERM_ATTACH,
    PERM_EMBED,
    PERM_MANAGE_CH,
    PERM_MANAGE_MSG,
    PERM_MANAGE_WEBHOOKS,
  );

  const channelRes = await fetch(`${DISCORD_API}/guilds/${discordConfig.guildId}/channels`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: channelName,
      type: 0,
      parent_id: parentId,
      topic: `solarsupport:${ticket.id}\nsolarsupport_user:${ticket.discordId}`,
      permission_overwrites: [
        {
          id: discordConfig.guildId,
          type: 0,
          deny: allowBits(PERM_VIEW),
        },
        {
          id: discordConfig.staffRoleId,
          type: 0,
          allow: staffAllow,
        },
        {
          id: discordConfig.adminRoleId,
          type: 0,
          allow: staffAllow,
        },
        {
          id: botId,
          type: 1,
          allow: botAllow,
        },
      ],
    }),
  });

  if (!channelRes.ok) {
    // fallback: старый способ — пост в help-канал
    const helpId = discordConfig.helpChannelId;
    if (helpId) {
      await fetch(`${DISCORD_API}/channels/${helpId}/messages`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          content: `<@&${discordConfig.staffRoleId}> не удалось создать канал тикета #${ticket.number}`,
          embeds: [
            {
              title: `Тикет #${ticket.number} — ${ticket.subject.slice(0, 80)}`,
              description: ticket.body.slice(0, 1500),
              color: 0xfff200,
            },
          ],
        }),
      });
    }
    return null;
  }

  const channel = (await channelRes.json()) as { id: string };

  await postSupportChannelMessage(channel.id, supportTicketCard(ticket, discordConfig.staffRoleId));

  return { channelId: channel.id };
}

/** Удалить Discord-канал тикета после закрытия */
export async function deleteSupportChannel(channelId: string): Promise<boolean> {
  const headers = botHeaders();
  if (!headers) return false;
  const res = await fetch(`${DISCORD_API}/channels/${channelId}`, {
    method: "DELETE",
    headers,
  });
  return res.ok || res.status === 404;
}

export async function postSupportChannelMessage(
  channelId: string,
  message: string | object,
): Promise<string | null> {
  const headers = botHeaders();
  if (!headers) return null;
  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify(typeof message === "string" ? { content: message.slice(0, 1900), allowed_mentions: { parse: [] } } : message),
  });
  if (!res.ok) return null;
  const msg = (await res.json()) as { id: string };
  return msg.id;
}

type SupportWebhook = { id: string; token?: string; name: string; type: number; user?: { id: string } };
const SUPPORT_WEBHOOK_NAME = "SolarMC Support";
const supportWebhookRequests = new Map<string, Promise<SupportWebhook | null>>();

async function findOrCreateSupportWebhook(channelId: string, headers: HeadersInit) {
  const endpoint = `${DISCORD_API}/channels/${channelId}/webhooks`;
  const [botId, res] = await Promise.all([
    getBotUserId(headers),
    fetch(endpoint, { headers, cache: "no-store", signal: AbortSignal.timeout(5000) }),
  ]);
  if (!botId || !res.ok) return null;
  const webhooks = await res.json() as SupportWebhook[];
  const existing = webhooks.find((hook) => hook.type === 1 && hook.name === SUPPORT_WEBHOOK_NAME && hook.user?.id === botId && hook.token);
  if (existing) return existing;
  const created = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ name: SUPPORT_WEBHOOK_NAME }),
    signal: AbortSignal.timeout(5000),
  });
  return created.ok ? await created.json() as SupportWebhook : null;
}

function getSupportWebhook(channelId: string, headers: HeadersInit) {
  const pending = supportWebhookRequests.get(channelId);
  if (pending) return pending;
  const request = findOrCreateSupportWebhook(channelId, headers)
    .catch(() => null)
    .finally(() => supportWebhookRequests.delete(channelId));
  supportWebhookRequests.set(channelId, request);
  return request;
}

function splitSupportReply(content: string) {
  const parts: string[] = [];
  while (content.length > 2000) {
    const space = Math.max(content.lastIndexOf("\n", 1999), content.lastIndexOf(" ", 1999));
    const endsOnHighSurrogate = /[\uD800-\uDBFF]/.test(content[1999]);
    const end = space >= 1000 ? space + 1 : endsOnHighSurrogate ? 1999 : 2000;
    parts.push(content.slice(0, end));
    content = content.slice(end);
  }
  if (content.trim()) parts.push(content);
  return parts;
}

export async function postSupportReply(ticket: Pick<SupportTicket, "id" | "discordChannelId">, message: SupportMessage) {
  const channelId = ticket.discordChannelId;
  const headers = botHeaders();
  if (!channelId || !headers) return null;
  const hook = await getSupportWebhook(channelId, headers);
  const username = message.authorUsername.replace(/\s+/g, " ").trim() || "SolarMC";
  const urls = message.evidenceUrls ?? [];
  const parts = splitSupportReply([message.body, ...urls].join("\n"));
  let firstId: string | null = null;
  for (const [index, content] of parts.entries()) {
    let messageId = null;
    if (hook?.token) {
      const res = await fetch(`${DISCORD_API}/webhooks/${hook.id}/${hook.token}?wait=true`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, username: username.slice(0, 80), avatar_url: message.authorAvatar, allowed_mentions: { parse: [] } }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) messageId = (await res.json() as { id: string }).id;
      else if (![400, 401, 403, 404, 429].includes(res.status)) return firstId;
    }
    if (!messageId) {
      messageId = await postSupportChannelMessage(channelId, {
        ...supportReplyPreview(ticket.id, username, message.authorAvatar, content),
        nonce: `${message.id.replace(/-/g, "").slice(0, 22)}-${index}`,
        enforce_nonce: true,
      });
    }
    if (!messageId) return firstId;
    firstId ??= messageId;
  }
  return firstId;
}

export type DiscordChannelMessage = {
  id: string;
  content: string;
  authorId: string;
  authorUsername: string;
  authorAvatar?: string;
  authorBot: boolean;
  createdAt: string;
  attachments: string[];
};

export async function fetchSupportChannelMessages(
  channelId: string,
  afterMessageId?: string,
): Promise<DiscordChannelMessage[]> {
  const headers = botHeaders();
  if (!headers) return [];

  const params = new URLSearchParams({ limit: "50" });
  if (afterMessageId) params.set("after", afterMessageId);

  const res = await fetch(
    `${DISCORD_API}/channels/${channelId}/messages?${params}`,
    { headers, cache: "no-store" },
  );
  if (!res.ok) return [];

  const raw = (await res.json()) as Array<{
    id: string;
    content?: string;
    timestamp: string;
    webhook_id?: string;
    author: { id: string; username: string; avatar?: string | null; bot?: boolean };
    attachments?: Array<{ url: string }>;
    embeds?: unknown[];
  }>;

  // Discord отдаёт от новых к старым — разворачиваем
  return raw
    .slice()
    .reverse()
    .map((m) => ({
      id: m.id,
      content: (m.content ?? "").trim(),
      authorId: m.author.id,
      authorUsername: m.author.username,
      authorAvatar: supportAvatar(m.author.id, m.author.avatar),
      authorBot: Boolean(m.author.bot || m.webhook_id),
      createdAt: m.timestamp,
      attachments: (m.attachments ?? []).map((a) => a.url),
    }));
}

function siteBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.SITE_URL?.replace(/\/$/, "") ||
    ""
  );
}

async function openDiscordDm(discordId: string, headers: HeadersInit) {
  const res = await fetch(`${DISCORD_API}/users/@me/channels`, {
    method: "POST",
    headers,
    body: JSON.stringify({ recipient_id: discordId }),
  });
  return res.ok ? (await res.json() as { id: string }).id : null;
}

async function sendDiscordDmPayload(discordId: string, payload: object) {
  const headers = botHeaders();
  if (!headers) return false;
  const channelId = await openDiscordDm(discordId, headers);
  return channelId ? Boolean(await postSupportChannelMessage(channelId, payload)) : false;
}

/** Личное сообщение от бота (если у пользователя открыты ЛС) */
export async function sendDiscordDm(
  discordId: string,
  embed: { title: string; description: string; color?: number; url?: string },
): Promise<boolean> {
  return sendDiscordDmPayload(discordId, {
    embeds: [{
      ...embed,
      title: embed.title.slice(0, 256),
      description: embed.description.slice(0, 4000),
      color: embed.color ?? 0xfff200,
      footer: { text: "SolarMC" },
      timestamp: new Date().toISOString(),
    }],
    allowed_mentions: { parse: [] },
  });
}

export async function dmSupportStatus(ticket: Pick<SupportTicket, "id" | "number" | "discordId">, status: "open" | "closed", by: string) {
  return sendDiscordDmPayload(ticket.discordId, supportStatusCard(ticket, status, by));
}

type LegacySupportMessage = {
  id: string;
  flags: number;
  timestamp: string;
  content: string;
  author: { id: string };
  embeds?: { title?: string; description?: string; url?: string; footer?: { text: string } }[];
  components?: { components?: { custom_id?: string }[] }[];
};

export async function refreshSupportDiscordCards(ticket: SupportTicket) {
  const authHeaders = botHeaders();
  if (!authHeaders) throw new Error("Discord is unavailable");
  const headers: HeadersInit = authHeaders;
  const botId = await getBotUserId(headers);
  if (!botId) throw new Error("Discord bot is unavailable");

  const firstMessage = ticket.messages[0];
  const replies = new Map(ticket.messages.map((message) => [message.discordMessageId, message]));
  const avatars = new Map<string, string | undefined>();
  let updated = 0;
  let failed = 0;

  async function getAvatar(id: string, existing?: string) {
    if (existing) return existing;
    if (!avatars.has(id)) {
      const res = await fetch(`${DISCORD_API}/users/${id}`, { headers, cache: "no-store" });
      const user = res.ok ? (await res.json() as { avatar?: string }) : null;
      avatars.set(id, supportAvatar(id, user?.avatar));
    }
    return avatars.get(id);
  }

  async function scan(channelId: string, direct: boolean) {
    const endpoint = `${DISCORD_API}/channels/${channelId}/messages`;
    const params = new URLSearchParams({ limit: "100" });
    const cutoff = Date.parse(ticket.createdAt) - 60_000;
    for (;;) {
      const res = await fetch(`${endpoint}?${params}`, { headers, cache: "no-store" });
      if (!res.ok) {
        failed += 1;
        return;
      }
      const messages = await res.json() as LegacySupportMessage[];
      for (const message of messages) {
        if (Date.parse(message.timestamp) < cutoff) return;
        if (message.author.id !== botId || message.flags & COMPONENTS_V2) continue;

        let payload: ReturnType<typeof supportReplyCard> | undefined;
        if (direct) {
          const embed = message.embeds?.[0];
          const title = embed?.title;
          if (!embed || !title || embed.footer?.text !== "SolarMC") continue;
          if (embed.url && !embed.url.endsWith(`/support/${ticket.id}`)) continue;
          const body = (embed.description ?? "").split(/\n+\[Открыть на сайте\]\(/)[0].trim();
          if (title === `💬 Ответ по тикету #${ticket.number}`) {
            const matches = ticket.messages.filter((reply) => reply.authorRole === "staff" && reply.body.slice(0, 300).trim() === body);
            const reply = matches.length === 1 ? matches[0] : undefined;
            payload = supportReplyCard(ticket, reply ?? {
              authorUsername: "Поддержка SolarMC", authorRole: "staff", body,
            }, reply && await getAvatar(reply.authorDiscordId, reply.authorAvatar));
          } else if (title === `🔒 Тикет #${ticket.number} закрыт` || title === `🔓 Тикет #${ticket.number} снова открыт`) {
            const by = body.match(/^Модератор (.+) (?:закрыл|снова открыл) тикет\.$/)?.[1] ?? "Команда SolarMC";
            payload = supportStatusCard(ticket, title.startsWith("🔒") ? "closed" : "open", by);
          }
        } else if (message.components?.some((row) => row.components?.some((button) => button.custom_id === `ssup_c:${ticket.id}`))) {
          payload = supportTicketCard({ ...ticket, body: firstMessage?.body ?? ticket.subject, categoryLabel: supportCategoryLabels[ticket.category] });
        } else if (message.content.startsWith("🌐 **")) {
          const legacy = message.content.match(/^🌐 \*\*(.+?)\*\* \(сайт\):\n([\s\S]*)$/);
          const reply = replies.get(message.id) ?? (legacy && ticket.messages.find((entry) =>
            (entry.authorRole === "staff" ? `${entry.authorUsername} · Staff` : ticket.mcNick ?? entry.authorUsername) === legacy[1] &&
            [entry.body, ...(entry.evidenceUrls?.length ? ["", "Доказательства:", ...entry.evidenceUrls] : [])].join("\n") === legacy[2]
          ));
          if (reply) payload = supportReplyCard(ticket, reply, await getAvatar(reply.authorDiscordId, reply.authorAvatar));
        }
        if (!payload) continue;

        const edited = await fetch(`${endpoint}/${message.id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ ...payload, flags: message.flags | COMPONENTS_V2, content: null, embeds: [] }),
        });
        if (edited.ok) updated += 1;
        else failed += 1;
      }
      const oldest = messages.at(-1);
      if (messages.length < 100 || !oldest) return;
      params.set("before", oldest.id);
    }
  }

  if (ticket.discordChannelId) await scan(ticket.discordChannelId, false);
  const dmChannelId = await openDiscordDm(ticket.discordId, headers);
  if (dmChannelId) await scan(dmChannelId, true);
  else failed += 1;
  return { updated, failed };
}

export async function dmSupportReply(input: {
  discordId: string;
  ticketNumber: number;
  ticketId: string;
  preview: string;
  fromStaff: boolean;
  /** По умолчанию support; для заявок — applications */
  kind?: "support" | "application";
  authorName?: string;
  authorAvatar?: string;
  evidenceUrls?: string[];
}) {
  if (input.kind !== "application") {
    return sendDiscordDmPayload(input.discordId, supportReplyPreview(
      input.ticketId,
      input.authorName ?? "Поддержка SolarMC",
      input.authorAvatar,
      input.preview,
      input.evidenceUrls,
    ));
  }

  const base = siteBaseUrl();
  const href = base ? `${base}/applications/${input.ticketId}` : undefined;
  const num = input.ticketNumber ? `#${input.ticketNumber}` : "";
  return sendDiscordDm(input.discordId, {
    title: input.fromStaff
      ? `💬 Ответ по заявке ${num}`.trim()
      : `💬 Новое сообщение в заявке ${num}`.trim(),
    description: [
      input.preview.slice(0, 300) || "Новое сообщение",
      href ? `\n[Открыть на сайте](${href})` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    color: 0xfff200,
    url: href,
  });
}

export async function dmApplicationDecision(input: {
  discordId: string;
  approved: boolean;
  mcNick?: string;
  reason?: string;
}) {
  const base = siteBaseUrl();
  const profile = base ? `${base}/profile` : undefined;
  if (input.approved) {
    return sendDiscordDm(input.discordId, {
      title: "✅ Заявка одобрена",
      description: [
        "Твоя заявка на проходку SolarMC **одобрена**.",
        input.mcNick ? `Ник: **${input.mcNick}**` : "",
        "Заходи на сервер — роль Player выдана.",
        profile ? `\n[Личный кабинет](${profile})` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      color: 0x4ade80,
      url: profile,
    });
  }
  return sendDiscordDm(input.discordId, {
    title: "❌ Заявка отклонена",
    description: [
      "Твоя заявка на проходку SolarMC **отклонена**.",
      input.reason ? `Причина: ${input.reason}` : "Причина не указана.",
      "Можно подать новую через 24 часа.",
      profile ? `\n[Личный кабинет](${profile})` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    color: 0xf87171,
    url: profile,
  });
}

export { isPassTicketChannelName, parsePassTicketNumber };
