import Link from "next/link";
import { ContentCard, PageShell } from "@/components/page-shell";
import { getEnrichedSession } from "@/lib/auth";
import { getSupportTickets } from "@/lib/support-db";
import { supportStatusLabels } from "@/lib/support-labels";

export const metadata = { title: "Суды" };

export default async function CourtsPage() {
  const session = await getEnrichedSession();
  const cases = session ? (await getSupportTickets()).filter(
    (ticket) => ticket.category === "report" && (session.isAdmin || ticket.discordId === session.discordId),
  ) : [];

  return (
    <PageShell title="Суды" description="Подай жалобу и следи за её рассмотрением.">
      <div className="mb-5">
        <Link href={session ? "/support" : "/api/auth/discord"} className="btn-primary">
          {session ? "Подать жалобу" : "Войти через Discord"}
        </Link>
      </div>
      {session && (["На рассмотрении", "Завершённые"] as const).map((heading, index) => {
        const items = cases.filter((ticket) => (ticket.status === "closed") === Boolean(index));
        return (
          <ContentCard key={heading} className="mb-4 space-y-3">
            <h2 className="text-xl font-semibold">{heading}</h2>
            {items.length === 0 && <p className="text-muted-foreground">Дел пока нет.</p>}
            {items.map((ticket) => (
              <Link key={ticket.id} href={`/support/${ticket.id}`} className="block rounded-lg border border-border p-3 hover:border-solar-gold">
                <strong>#{ticket.number} · {ticket.subject}</strong>
                <p className="text-sm text-muted-foreground">{supportStatusLabels[ticket.status]}</p>
              </Link>
            ))}
          </ContentCard>
        );
      })}
    </PageShell>
  );
}
