"use client";

import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/types";

export function useSessionUser() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const signedIn = Boolean(user);
  useEffect(() => {
    if (!signedIn) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetch("/api/auth/me", { cache: "no-store" }).catch(() => {});
      }
    }, 90_000);
    return () => window.clearInterval(timer);
  }, [signedIn]);

  return { user, loading };
}
