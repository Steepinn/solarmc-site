import { NextRequest, NextResponse } from "next/server";
import { getEnrichedSession } from "@/lib/auth";
import { isDiscordId, resetApplicationCooldown } from "@/lib/application-cooldown";

export async function POST(request: NextRequest) {
  const session = await getEnrichedSession();
  if (!session?.isAdministrator) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const discordId = String(body?.discordId ?? "").trim();
  if (!isDiscordId(discordId)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  await resetApplicationCooldown(discordId);
  return NextResponse.json({ ok: true });
}
