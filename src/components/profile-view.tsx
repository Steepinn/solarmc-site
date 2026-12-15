import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Shield } from "lucide-react";
import { AchievementsShowcase } from "@/components/achievements-showcase";
import { AdminBlockButton } from "@/components/admin-block-button";
import { ProfileSettingsForm } from "@/components/profile-settings-form";
import { ContentCard } from "@/components/page-shell";
import type { AdvancementsSummary } from "@/lib/minecraft-advancements";
import type { ProfileSettings } from "@/lib/profile-settings";

type RoleChip = { key: string; label: string; color: string };

export type ProfileViewProps = {
  displayName: string;
  username: string;
  mcNick: string | null;
  avatar: string | null;
  advancements: AdvancementsSummary;
  profileSettings: ProfileSettings;
  isOwner: boolean;
  roles?: RoleChip[];
  hasWhitelist?: boolean;
  applicationStatus?: string | null;
  viewerIsAdmin?: boolean;
  targetDiscordId?: string | null;
  isBlocked?: boolean;
  blockReason?: string | null;
};

export function ProfileView({
  displayName,
  username,
  mcNick,
  avatar,
  advancements,
  profileSettings,
  isOwner,
  roles = [],
  hasWhitelist,
  applicationStatus,
  viewerIsAdmin,
  targetDiscordId,
  isBlocked,
  blockReason,
}: ProfileViewProps) {
  const bio = profileSettings.bio.trim();

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:pt-8">
      <ContentCard className="p-4 sm:p-6">
        <div className="flex items-start gap-4 sm:gap-5">
          {avatar ? (
            <Image
              src={avatar}
              alt={displayName}
              width={96}
              height={96}
              className="size-16 shrink-0 rounded-2xl ring-2 ring-solar-gold/30 sm:size-24"
              unoptimized={avatar.includes("discordapp.com")}
            />
          ) : (
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-muted text-2xl font-bold text-solar-gold sm:size-24 sm:text-3xl">
              {(displayName[0] ?? "?").toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="min-w-0 break-words font-display text-2xl font-bold sm:text-3xl">
                {displayName}
              </h1>
              {hasWhitelist && (
                <span
                  role="img"
                  tabIndex={0}
                  aria-labelledby="profile-pass-status"
                  className="group relative inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-green-500/15 text-green-400 outline-offset-2 focus-visible:outline-2 focus-visible:outline-green-400"
                >
                  <BadgeCheck className="size-4" aria-hidden />
                  <span
                    id="profile-pass-status"
                    className="pointer-events-none absolute end-0 top-full z-10 mt-2 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus:opacity-100"
                  >
                    Проходка активна
                  </span>
                </span>
              )}
            </div>
            {mcNick && mcNick !== username ? (
              <p className="text-sm text-muted-foreground">Discord: {username}</p>
            ) : mcNick ? (
              <p className="text-sm text-solar-gold">MC: {mcNick}</p>
            ) : isOwner ? (
              <p className="text-sm text-muted-foreground">Привяжи MC: /dslink в игре</p>
            ) : null}

            {bio && !isOwner ? (
              <p className="user-content mt-4 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                {bio}
              </p>
            ) : null}

            {isBlocked ? (
              <p className="mt-4 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">
                Заблокирован
                {blockReason ? `: ${blockReason}` : null}
              </p>
            ) : null}
          </div>
        </div>
      </ContentCard>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <ContentCard>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="size-4 text-solar-gold" aria-hidden />
            Роли
          </h2>
          {roles.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {roles.map(({ key, label, color }) => (
                <li
                  key={key}
                  className="rounded-full px-2.5 py-1 text-xs font-medium"
                  style={{ backgroundColor: `${color}22`, color }}
                >
                  {label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Без ролей</p>
          )}
        </ContentCard>
        <AchievementsShowcase {...advancements} compact />
      </div>

      {isOwner ? (
        <ContentCard className="mt-4 p-4 sm:p-6">
          <h3 className="font-semibold">О себе</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Текст видят все на странице профиля.
          </p>
          <div className="mt-4">
            <ProfileSettingsForm initialBio={profileSettings.bio} />
          </div>
        </ContentCard>
      ) : null}

      {isOwner && !hasWhitelist ? (
        <ContentCard className="mt-4 p-4 sm:p-6">
          <h3 className="font-semibold">Заявка на проходку</h3>
          {applicationStatus ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Статус заявки: {applicationStatus}
            </p>
          ) : (
            <Link href="/applications" className="btn-primary mt-3 inline-flex">
              Подать заявку
            </Link>
          )}
        </ContentCard>
      ) : null}

      {viewerIsAdmin && targetDiscordId && !isOwner ? (
        <ContentCard className="mt-4 p-4 sm:p-6">
          <AdminBlockButton
            discordId={targetDiscordId}
            initiallyBlocked={Boolean(isBlocked)}
            initialReason={blockReason}
          />
        </ContentCard>
      ) : null}
    </div>
  );
}
