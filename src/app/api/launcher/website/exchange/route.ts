import { NextRequest, NextResponse } from "next/server";
import { redeemLauncherCode } from "@/lib/launcher-website";
import { isUserBlocked } from "@/lib/site-blocks";

export async function POST(req: NextRequest) {
  const data = await req.json().catch(() => null);
  const result = redeemLauncherCode(data?.code, data?.verifier);
  const headers = { "Cache-Control": "no-store" };
  if (!result || await isUserBlocked(result.discordId)) {
    return NextResponse.json({ error: "invalid_website_code" }, { status: 401, headers });
  }
  return NextResponse.json(result, { headers });
}
