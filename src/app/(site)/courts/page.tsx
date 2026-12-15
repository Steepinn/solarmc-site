import Link from "next/link";
import { ContentCard, PageShell } from "@/components/page-shell";
import { getEnrichedSession } from "@/lib/auth";
import { canJudge, readCases } from "@/lib/courts";
import { fileClaim } from "./actions";

export const metadata = { title: "Суды" };

export default async function CourtsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getEnrichedSession();
  const { error } = await searchParams;
  const judge = user && canJudge(user);
  const cases = (await readCases()).filter((item) => item.verdict || (user && (
    judge || item.claimantId === user.discordId || item.respondentId === user.discordId
  )));

  return (
    <PageShell title="Суды" description="Иски подаются на сайте. Заседания проходят в Minecraft.">
      {user && (user.hasWhitelist || user.isAdmin) ? (
        <ContentCard className="mb-5">
          <details open={Boolean(error)}>
            <summary className="cursor-pointer text-lg font-semibold">Подать иск</summary>
            <form action={fileClaim} className="mt-4 grid gap-3">
              {error && <p role="alert" className="text-red-400">{error === "respondent" ? "Укажи ник игрока, который входил на сайт, или Discord ID участника сервера." : "Заполни все поля."}</p>}
              <label>Ответчик<input className="input-field block w-full" name="respondent" required maxLength={80} placeholder="Ник Minecraft или Discord ID" /></label>
              <label>Тема<input className="input-field block w-full" name="subject" required maxLength={120} /></label>
              <label>Что произошло и чего ты просишь<textarea className="input-field block w-full" name="claim" required maxLength={4000} rows={5} /></label>
              <button className="btn-primary justify-self-start">Подать иск</button>
            </form>
          </details>
        </ContentCard>
      ) : null}
      {(["Открытые дела", "Вердикты"] as const).map((title, index) => {
        const items = cases.filter((item) => Boolean(item.verdict) === Boolean(index));
        return (
          <ContentCard key={title} className="mb-4 space-y-3">
            <h2 className="text-xl font-semibold">{title}</h2>
            {items.length === 0 && <p className="text-muted-foreground">Дел пока нет.</p>}
            {items.map((item) => (
              <Link key={item.id} href={`/courts/${item.id}`} className="block rounded-lg border border-border p-3 hover:border-solar-gold">
                <strong>{item.subject}</strong>
                <p className="text-sm text-muted-foreground">{item.verdict ? "Вердикт опубликован" : item.hearing ? "Заседание назначено" : "Ожидает назначения"}</p>
              </Link>
            ))}
          </ContentCard>
        );
      })}
    </PageShell>
  );
}
