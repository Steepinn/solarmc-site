import type { SupportMessage, SupportTicket } from "./types";

export const COMPONENTS_V2 = 1 << 15;
const SOLAR_GOLD = 0xffcc33;
const SLATE = 0x94a3b8;

const text = (content: string) => ({ type: 10, content });
const divider = { type: 14, divider: true, spacing: 1 };
const row = (...components: object[]) => ({ type: 1, components });
const link = (label: string, url: string) => ({ type: 2, style: 5, label, url });
const singleLine = (value: string) => value.replace(/\s+/g, " ").trim();

export function supportTicketUrl(id: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.SITE_URL?.trim() || "https://solarmc.ink";
  return `${base.replace(/\/+$/, "")}/support/${encodeURIComponent(id)}`;
}

export function supportAvatar(id: string, avatar?: string | null, guildId?: string) {
  if (!/^\d{17,20}$/.test(id)) return undefined;
  const hash = avatar?.match(/^(?:https:\/\/cdn\.discordapp\.com\/avatars\/\d+\/)?((?:a_)?[a-f\d]{32})(?:\.(?:png|gif|webp)(?:\?.*)?)?$/i)?.[1];
  if (hash) {
    const path = guildId ? `guilds/${guildId}/users/${id}/avatars` : `avatars/${id}`;
    return `https://cdn.discordapp.com/${path}/${hash}.${hash.startsWith("a_") ? "gif" : "png"}?size=128`;
  }
  const index = (BigInt(id) >> BigInt(22)) % BigInt(6);
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export function supportReplyPreview(
  ticketId: string,
  username: string,
  avatar: string | undefined,
  body: string,
  urls: string[] = [],
) {
  return {
    embeds: [{
      author: { name: singleLine(username).slice(0, 256) || "Поддержка SolarMC", icon_url: avatar, url: supportTicketUrl(ticketId) },
      description: body || undefined,
      fields: urls.length ? [{
        name: "Вложения",
        value: urls.map((url, index) => `[Открыть ${index + 1}](<${url}>)`).join("\n").slice(0, 1024),
      }] : undefined,
    }],
    allowed_mentions: { parse: [] },
  };
}

function heading(content: string, avatar?: string) {
  return avatar
    ? { type: 9, components: [text(content)], accessory: { type: 11, media: { url: avatar } } }
    : text(content);
}

export function supportImageUrl(value: string) {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && /\.(?:png|jpe?g|webp|gif|avif)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

function evidence(urls: string[] = []) {
  const unique = [...new Set(urls)].slice(0, 10);
  const images = unique.filter(supportImageUrl);
  const files = unique.filter((url) => !images.includes(url));
  return [
    ...(images.length ? [{ type: 12, items: images.map((url) => ({ media: { url } })) }] : []),
    ...files.map((url, index) => text(`[Открыть вложение ${index + 1}](<${url}>)`)),
  ];
}

function bodyBlocks(body: string, title = "") {
  const blocks = body ? [text(title + body.slice(0, 3800))] : [];
  if (body.length > 3800) blocks.push(text(body.slice(3800, 4000)));
  return blocks;
}

function card(components: object[], color = SOLAR_GOLD, roleId?: string) {
  return {
    flags: COMPONENTS_V2,
    components: [{ type: 17, accent_color: color, components }],
    allowed_mentions: { parse: [], roles: roleId ? [roleId] : [] },
  };
}

export type SupportTicketCardInput = Pick<SupportTicket,
  "id" | "number" | "discordId" | "discordUsername" | "discordAvatar" | "category" |
  "subject" | "evidenceUrls" | "rulePoint" | "incidentAt" | "reportedPlayer" | "mcNick"
> & { body: string; categoryLabel: string };

export function supportTicketCard(ticket: SupportTicketCardInput, roleId?: string) {
  const date = ticket.incidentAt ? Date.parse(ticket.incidentAt) : NaN;
  const details = [
    `**Игрок** · <@${ticket.discordId}>`,
    ticket.mcNick && `**Ник Minecraft** · ${singleLine(ticket.mcNick)}`,
    ticket.reportedPlayer && `**Жалоба на** · ${singleLine(ticket.reportedPlayer)}`,
    ticket.rulePoint && `**Пункт правил** · ${singleLine(ticket.rulePoint)}`,
    Number.isFinite(date) && `**Когда** · <t:${Math.floor(date / 1000)}:f>`,
  ].filter(Boolean).join("\n");
  return card([
    ...(roleId ? [text(`<@&${roleId}>`)] : []),
    heading(`-# ПОДДЕРЖКА SOLARMC · ${ticket.categoryLabel}\n## Тикет #${ticket.number} · ${singleLine(ticket.subject)}`,
      supportAvatar(ticket.discordId, ticket.discordAvatar)),
    divider,
    text(details),
    ...bodyBlocks(ticket.body, "### Описание\n"),
    ...evidence(ticket.evidenceUrls),
    divider,
    row(
      link("Открыть тикет на сайте", supportTicketUrl(ticket.id)),
      { type: 2, style: 4, label: "Закрыть", custom_id: `ssup_c:${ticket.id}` },
      { type: 2, style: 2, label: "Открыть снова", custom_id: `ssup_o:${ticket.id}` },
    ),
  ], SOLAR_GOLD, roleId);
}

export function supportReplyCard(
  ticket: Pick<SupportTicket, "id" | "number">,
  message: Pick<SupportMessage, "authorUsername" | "authorRole" | "body" | "evidenceUrls">,
  avatar?: string,
) {
  const staff = message.authorRole === "staff";
  return card([
    heading(`-# ТИКЕТ #${ticket.number} · ${staff ? "КОМАНДА SOLARMC" : "ИГРОК"}\n### ${singleLine(message.authorUsername)}`, avatar),
    ...bodyBlocks(message.body),
    ...evidence(message.evidenceUrls),
    row(link("Открыть тикет на сайте", supportTicketUrl(ticket.id))),
  ], staff ? SOLAR_GOLD : SLATE);
}

export function supportStatusCard(ticket: Pick<SupportTicket, "id" | "number">, status: "open" | "closed", by: string) {
  const closed = status === "closed";
  return card([
    text(`-# ПОДДЕРЖКА SOLARMC\n## Тикет #${ticket.number} ${closed ? "закрыт" : "снова открыт"}\nМодератор · ${singleLine(by)}`),
    row(link("Открыть тикет на сайте", supportTicketUrl(ticket.id))),
  ], closed ? SLATE : SOLAR_GOLD);
}
