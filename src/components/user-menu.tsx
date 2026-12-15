"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ClipboardList,
  LifeBuoy,
  LogIn,
  LogOut,
  Shield,
  User,
} from "lucide-react";
import { useSessionUser } from "@/hooks/use-session-user";
import { cn } from "@/lib/utils";

export function UserMenu() {
  const { user, loading } = useSessionUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  if (loading) {
    return <div className="size-11 shrink-0 rounded-xl bg-muted/40 animate-pulse" aria-hidden />;
  }

  if (!user) {
    return (
      <Link
        href="/api/auth/discord"
        className="pressable inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent sm:px-3"
        aria-label="Войти через Discord"
      >
        <LogIn className="size-4 shrink-0" aria-hidden />
        <span className="hidden sm:inline">Войти</span>
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Меню профиля"
        className="solar-profile-button flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card/80 px-2.5 py-1.5 transition-colors hover:bg-accent"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Image
          src={user.avatar}
          alt=""
          width={32}
          height={32}
          className="rounded-lg ring-1 ring-solar-gold/30"
        />
        <span className="hidden max-w-[120px] truncate text-sm font-medium md:inline">
          {user.mcNick ?? user.username}
        </span>
        <ChevronDown className={cn("size-4 opacity-60 transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="absolute end-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl border border-border bg-card p-2 shadow-2xl">
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate font-semibold">{user.username}</p>
            {user.mcNick ? (
              <p className="text-xs text-solar-gold">MC: {user.mcNick}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Привяжи /dslink в игре</p>
            )}
          </div>

          <nav className="py-1">
            <UserProfileLinks user={user} onNavigate={() => setOpen(false)} />
          </nav>

          <form action="/api/auth/logout" method="POST" className="border-t border-border pt-1">
            <button type="submit" className="menu-item w-full text-red-400">
              <LogOut className="size-4" />
              Выйти
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export function UserProfileLinks({
  user,
  onNavigate,
}: {
  user: NonNullable<ReturnType<typeof useSessionUser>["user"]>;
  onNavigate?: () => void;
}) {
  return (
    <>
      <MenuLink
        href={`/u/${encodeURIComponent(user.mcNick?.trim() || user.username || user.discordId)}`}
        icon={<User className="size-4" />}
        onClick={onNavigate}
      >
        Профиль
      </MenuLink>
      <MenuLink
        href="/applications"
        icon={<ClipboardList className="size-4" />}
        onClick={onNavigate}
      >
        Заявки на проходку
      </MenuLink>
      <MenuLink href="/support" icon={<LifeBuoy className="size-4" />} onClick={onNavigate}>
        Техподдержка
      </MenuLink>
      {user.isAdmin ? (
        <MenuLink href="/admin" icon={<Shield className="size-4" />} onClick={onNavigate}>
          Админ-панель
        </MenuLink>
      ) : null}
    </>
  );
}

function MenuLink({
  href,
  children,
  icon,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link href={href} onClick={onClick} className="menu-item">
      {icon}
      {children}
    </Link>
  );
}
