"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getEnrichedSession, fetchGuildMemberByBot } from "@/lib/auth";
import { canJudge, canModerateCourt, saveCase, type CourtCase } from "@/lib/courts";
import { sendDiscordDm } from "@/lib/discord-bot";
import { createNotification } from "@/lib/notifications-db";
import { getSiteUserBySlug } from "@/lib/site-users";

function value(form: FormData, key: string, max: number) {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

export async function fileClaim(form: FormData) {
  const user = await getEnrichedSession();
  if (!user?.hasWhitelist && !user?.isAdmin) redirect("/applications");
  const respondent = value(form, "respondent", 80).replace(/^<@!?(\d+)>$/, "$1");
  const subject = value(form, "subject", 120);
  const claim = value(form, "claim", 4000);
  if (!respondent || !subject || !claim) redirect("/courts?error=fields");

  const account = /^\d{17,20}$/.test(respondent) ? null : await getSiteUserBySlug(encodeURIComponent(respondent));
  const respondentId = account?.discordId ?? respondent;
  if (!/^\d{17,20}$/.test(respondentId) || respondentId === user.discordId || !(await fetchGuildMemberByBot(respondentId))) {
    redirect("/courts?error=respondent");
  }

  const id = randomUUID();
  await saveCase((cases) => cases.unshift({
    id, claimantId: user.discordId, claimant: user.mcNick || user.username,
    respondentId, respondent: account?.mcNick || account?.username || respondent,
    subject, claim, createdAt: new Date().toISOString(),
  }));
  revalidatePath("/courts");
  redirect(`/courts/${id}`);
}

async function notify(item: CourtCase, title: string, description: string) {
  const href = `/courts/${item.id}`;
  const url = new URL(href, process.env.SITE_URL || "https://solarmc.ink").href;
  const parties = [item.claimantId, item.respondentId];
  for (const userId of parties) {
    await createNotification({ audience: "user", userId, title, body: description.slice(0, 140), href });
  }
  const delivered = await Promise.allSettled(parties.map((userId) =>
    sendDiscordDm(userId, { title, description, url }),
  ));
  return delivered.every((result) => result.status === "fulfilled" && result.value);
}

export async function manageCase(id: string, form: FormData) {
  const user = await getEnrichedSession();
  if (!user || !canModerateCourt(user)) redirect("/courts");
  const action = value(form, "action", 20);
  const location = value(form, "location", 160);
  const time = Date.parse(value(form, "at", 20) + "Z");
  const verdict = value(form, "verdict", 4000);
  const reason = value(form, "reason", 1000);
  let updated: CourtCase | undefined;
  await saveCase((cases) => {
    const item = cases.find((record) => record.id === id);
    if (!item || item.verdict || item.decision?.kind === "rejected") return;
    if (action === "schedule" && canJudge(user) && location && time > Date.now()) {
      item.hearing = { at: new Date(time).toISOString(), location };
      delete item.decision;
    } else if (action === "verdict" && canJudge(user) && verdict && item.hearing && Date.parse(item.hearing.at) <= Date.now()) {
      item.verdict = { text: verdict, judge: user.mcNick || user.username, at: new Date().toISOString() };
    } else if (action === "cancel" && item.hearing && reason) {
      delete item.hearing;
      item.decision = { kind: "cancelled", reason };
    } else if (action === "reject" && !item.hearing && reason) {
      item.decision = { kind: "rejected", reason };
    } else {
      return;
    }
    updated = item;
  });

  const href = `/courts/${id}`;
  if (!updated) redirect(href + "?notice=invalid");
  const titles: Record<string, string> = {
    schedule: "Назначено заседание SolarMC",
    verdict: "Опубликован вердикт SolarMC",
    cancel: "Заседание SolarMC отменено",
    reject: "Иск SolarMC отклонён",
  };
  const description = updated.decision
    ? updated.subject + "\n" + updated.decision.reason
    : updated.verdict
    ? updated.subject
    : `${updated.subject}\nДата и время: <t:${Math.floor(Date.parse(updated.hearing!.at) / 1000)}:F>\nМесто в игре: ${updated.hearing!.location}`;
  const delivered = await notify(updated, titles[action], description);
  revalidatePath("/courts");
  revalidatePath(href);
  redirect(href + (delivered ? "?notice=sent" : "?notice=partial"));
}
