import { discordFetch } from "./discord-api";
import { discordConfig } from "./bot-config";
import { getApplications, upsertApplications } from "./db";
import { createSupportTicket, getSupportTickets } from "./support-db";

type Channel = { id: string; parent_id?: string; name: string; topic?: string };
type Component = { type: number; content?: string; components?: Component[]; accessory?: Component };

function cardText(components: Component[]): string[] {
  return components.flatMap((component) => [
    ...(component.type === 10 && component.content ? [component.content] : []),
    ...cardText(component.components ?? []),
  ]);
}

type Message = {
  author: { id: string };
  timestamp: string;
  components?: Component[];
  embeds: { title?: string; fields?: { name: string; value: string }[] }[];
};

let nextSync = 0;
let pending: Promise<void> | undefined;

export async function syncDiscordIntake() {
  if (pending) return pending;
  if (Date.now() < nextSync) return;
  nextSync = Date.now() + 30_000;
  pending = importChannels().catch((error: unknown) => {
    console.error("Discord intake failed", error);
  }).finally(() => { pending = undefined; });
  return pending;
}

async function importChannels() {
  const [channels, bot, apps, tickets] = await Promise.all([
    discordFetch<Channel[]>(`/guilds/${discordConfig.guildId}/channels`),
    discordFetch<{ id: string }>("/users/@me"),
    getApplications(),
    getSupportTickets(),
  ]);
  if (!channels || !bot) return;
  const known = new Set([...apps, ...tickets].map((item) => item.discordChannelId));
  for (const channel of channels) {
    const applicant = channel.topic?.match(/^solarbot_applicant:(\d+)$/m)?.[1];
    const messageId = channel.topic?.match(/^solarbot_msg:(\d+)$/m)?.[1];
    const support = channel.parent_id === discordConfig.supportCategoryId && channel.topic?.includes("solarbot_kind:admin_request") && channel.name.startsWith("запрос-");
    const application = channel.parent_id === discordConfig.applicationCategoryId && /^(заявка|zayavka)-/.test(channel.name);
    if (known.has(channel.id) || !applicant || !messageId || (!support && !application)) continue;

    const message = await discordFetch<Message>(`/channels/${channel.id}/messages/${messageId}`);
    const embed = message?.embeds[0];
    if (!message || message.author.id !== bot.id) continue;
    const text = cardText(message.components ?? []);
    const titleIndex = text.findIndex((line) => /^#{1,3}\s/.test(line));
    const title = embed?.title || text[titleIndex]?.replace(/^#{1,3}\s+/, "");
    if (!title) continue;
    const details = text.filter((_, index) => index !== titleIndex).join("\n\n");
    const fields = embed?.fields ?? [...details.matchAll(/\*\*([^*\n]+)\*\*[: ]*\s*([^\n]+)/g)].map((match) => ({name: match[1], value: match[2].trim()}));
    const field = (name: string) => fields.find((entry) => entry.name.toLowerCase().includes(name))?.value ?? "";
    const mcNick = field("ник minecraft").trim();
    const username = field("discord").replace(/<@!?\d+>/g, "").trim() || mcNick || "Игрок";

    if (support) {
      await createSupportTicket({
        discordId: applicant,
        discordUsername: username,
        discordChannelId: channel.id,
        mcNick,
        category: /жалоб/i.test(title) ? "report" : "other",
        subject: title,
        body: details || fields.map(({ name, value }) => `${name}\n${value}`).join("\n\n") || title,
        reportedPlayer: field("на кого") || field("нарушител") || undefined,
      });
    } else if (title.includes("Заявка на проходку") && mcNick) {
      await upsertApplications([{
        id: `discord-${channel.id}`,
        kind: "pass",
        discordId: applicant,
        discordUsername: username,
        mcNick,
        discordChannelId: channel.id,
        sourceChannel: "discord",
        status: "pending",
        realName: field("имя"),
        age: field("возраст"),
        hobby: field("хобби"),
        source: field("узнал"),
        rulesRead: field("правила"),
        weekdayHours: field("будни"),
        weekendHours: field("выходные"),
        ideaKnown: field("идея"),
        createdAt: message.timestamp,
      }]);
    }
  }
}
