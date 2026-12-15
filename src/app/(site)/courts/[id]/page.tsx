import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentCard, PageShell } from "@/components/page-shell";
import { getEnrichedSession } from "@/lib/auth";
import { canJudge, canModerateCourt, readCases } from "@/lib/courts";
import { manageCase } from "../actions";

const date = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });

export default async function CourtCasePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ id }, { notice }, user, cases] = await Promise.all([params, searchParams, getEnrichedSession(), readCases()]);
  const item = cases.find((record) => record.id === id);
  const judge = user && canJudge(user);
  const moderator = user && canModerateCourt(user);
  const participant = user && item && (item.claimantId === user.discordId || item.respondentId === user.discordId);
  if (!item || (!item.verdict && !moderator && !participant)) notFound();
  const manage = manageCase.bind(null, id);
  const hearingHeld = item.hearing && Date.parse(item.hearing.at) <= Date.now();

  return (
    <PageShell title={item.subject}>
      <Link href="/courts" className="mb-4 inline-block text-solar-gold">Все дела</Link>
      {notice && <p role="status" className="mb-4">{notice === "sent" ? "Уведомления отправлены обеим сторонам." : notice === "partial" ? "Изменения сохранены. Discord не подтвердил доставку всем участникам." : "Проверь введённые данные и время заседания."}</p>}
      {(moderator || participant) && (
        <ContentCard className="mb-4 space-y-2">
          <h2 className="text-xl font-semibold">Иск</h2>
          <p>Истец — {item.claimant}</p>
          <p>Ответчик — {item.respondent}</p>
          <p className="whitespace-pre-wrap">{item.claim}</p>
          {item.decision && <p>{item.decision.kind === "rejected" ? "Иск отклонён" : "Заседание отменено"} · {item.decision.reason}</p>}
          {item.hearing && <p>Заседание в игре — {date.format(new Date(item.hearing.at))} UTC · {item.hearing.location}</p>}
        </ContentCard>
      )}
      {item.verdict && (
        <ContentCard className="space-y-2">
          <h2 className="text-xl font-semibold">Вердикт</h2>
          <p className="whitespace-pre-wrap">{item.verdict.text}</p>
          <p className="text-sm text-muted-foreground">{item.verdict.judge} · {date.format(new Date(item.verdict.at))} UTC</p>
        </ContentCard>
      )}
      {moderator && !item.verdict && item.decision?.kind !== "rejected" && (
        <ContentCard className="space-y-6">
          {judge && <form action={manage} className="grid gap-3">
            <h2 className="text-xl font-semibold">Заседание в Minecraft</h2>
            <input type="hidden" name="action" value="schedule" />
            <label>Дата и время (UTC)<input className="input-field block w-full" type="datetime-local" name="at" required defaultValue={item.hearing?.at.slice(0, 16)} /></label>
            <label>Место в игре<input className="input-field block w-full" name="location" required maxLength={160} defaultValue={item.hearing?.location} placeholder="Мир, координаты или название суда" /></label>
            <button className="btn-primary justify-self-start">{item.hearing ? "Перенести и уведомить стороны" : "Назначить и уведомить стороны"}</button>
          </form>}
          <form action={manage} className="grid gap-3 border-t border-border pt-4">
            <input type="hidden" name="action" value={item.hearing ? "cancel" : "reject"} />
            <label>Причина<textarea className="input-field block w-full" name="reason" rows={2} required maxLength={1000} /></label>
            <button className="btn-secondary justify-self-start text-red-400">{item.hearing ? "Отменить заседание" : "Отклонить иск"}</button>
          </form>
          {judge && hearingHeld && <form action={manage} className="grid gap-3">
            <input type="hidden" name="action" value="verdict" />
            <label>Публичный вердикт<textarea className="input-field block w-full" name="verdict" rows={5} required maxLength={4000} /></label>
            <button className="btn-primary justify-self-start">Опубликовать вердикт</button>
          </form>}
        </ContentCard>
      )}
    </PageShell>
  );
}
