import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminBlockButton } from "@/components/admin-block-button";
import { ContentCard, PageShell } from "@/components/page-shell";
import { getEnrichedSession } from "@/lib/auth";
import { listBlockedUsers } from "@/lib/site-blocks";
import { listSiteUsers, profilePath } from "@/lib/site-users";

export default async function OnlinePage() {
  const session = await getEnrichedSession();
  if (!session?.isAdmin) notFound();

  const [users, blocks] = await Promise.all([listSiteUsers(), listBlockedUsers()]);
  const online = users.filter((user) => Date.parse(user.lastSeenAt) >= Date.now() - 180_000);
  return (
    <PageShell title="Онлайн на сайте" description="Пользователи, активные за последние три минуты.">
      <ContentCard className="space-y-3">
        {online.length === 0 && <p>Сейчас никого нет.</p>}
        {online.map((user) => (
          <div key={user.discordId} className="flex flex-wrap items-center justify-between gap-3">
            <Link href={profilePath(user)}>{user.mcNick ?? user.username}</Link>
            {user.discordId !== session.discordId && (
              <AdminBlockButton discordId={user.discordId} initiallyBlocked={blocks.some((block) => block.discordId === user.discordId)} />
            )}
          </div>
        ))}
      </ContentCard>
    </PageShell>
  );
}
