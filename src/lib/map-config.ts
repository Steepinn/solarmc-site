import botSync from "@/config/bot-sync.json";

export function getMapUpstream() {
  const configured = process.env.MAP_UPSTREAM?.trim() || process.env.NEXT_PUBLIC_MAP_URL?.trim();
  const fallback = process.env.NODE_ENV === "development"
    ? "http://localhost:8100"
    : botSync.serverInfo.dynmap?.trim() || "http://localhost:8100";
  return (configured || fallback).replace(/\/+$/, "");
}
