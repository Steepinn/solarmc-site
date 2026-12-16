import { NextResponse } from "next/server";
import { getMapUpstream } from "@/lib/map-config";
import { snapshotFile } from "@/lib/map-snapshot";

export const dynamic = "force-dynamic";

export async function GET() {
  const upstream = getMapUpstream();
  const signal = AbortSignal.timeout(6000);
  try {
    const snapshot = await snapshotFile(["settings.json"], "GET");
    if (snapshot) {
      const config = await snapshot.json();
      const ok = Array.isArray(config?.maps) && config.maps.length > 0;
      return NextResponse.json({ ok, source: "snapshot" });
    }
    const settings = await fetch(`${upstream}/settings.json`, {
      cache: "no-store",
      signal,
    });
    if (!settings.ok) return NextResponse.json({ ok: false });

    const config = await settings.json();
    if (!Array.isArray(config?.maps) || !config.maps.length) {
      return NextResponse.json({ ok: false });
    }

    const page = await fetch(`${upstream}/`, { cache: "no-store", signal });
    const ok = page.ok && (page.headers.get("content-type")?.includes("text/html") ?? false);
    await page.body?.cancel();
    return NextResponse.json({ ok });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
