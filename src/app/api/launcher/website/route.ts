import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDiscordOAuthUrl, getPublicOriginFromRequest, getSession } from "@/lib/auth";
import { isUserBlocked } from "@/lib/site-blocks";
import {
  issueLauncherCode, launcherRequestQuery, readLauncherRequest,
  LAUNCHER_OAUTH_COOKIE, LAUNCHER_OAUTH_PREFIX, LAUNCHER_WEBSITE_PATH,
} from "@/lib/launcher-website";

export async function GET(req: NextRequest) {
  const origin = getPublicOriginFromRequest(req);
  const request = readLauncherRequest(req.nextUrl.searchParams);
  if (!request) return NextResponse.redirect(`${origin}${LAUNCHER_WEBSITE_PATH}`);
  const nonce = randomBytes(32).toString("base64url");
  const url = getDiscordOAuthUrl(origin, LAUNCHER_OAUTH_PREFIX + nonce);
  if (!url) return NextResponse.redirect(`${origin}${LAUNCHER_WEBSITE_PATH}?${launcherRequestQuery(request)}&error=discord`);
  const oauth = new URL(url);
  oauth.searchParams.set("prompt", "consent");
  const res = NextResponse.redirect(oauth);
  res.cookies.set(LAUNCHER_OAUTH_COOKIE, `${nonce}.${request.challenge}.${request.port}`, {
    httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: "/", maxAge: 300,
  });
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
    return new NextResponse("Вход через сайт временно недоступен.", { status: 503 });
  }
  const origin = getPublicOriginFromRequest(req);
  if (req.headers.get("origin") !== origin) return new NextResponse("Forbidden", { status: 403 });
  const form = await req.formData();
  const request = readLauncherRequest({
    get: (key) => {
      const value = form.get(key);
      return typeof value === "string" ? value : null;
    },
  });
  if (!request) return new NextResponse("Неверная ссылка входа.", { status: 400 });

  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(`${origin}${LAUNCHER_WEBSITE_PATH}?${launcherRequestQuery(request)}`, 303);
  }
  if (await isUserBlocked(session.discordId)) {
    return new NextResponse("Аккаунт заблокирован.", { status: 403 });
  }
  const code = issueLauncherCode(request, session.discordId, session.mcNick);
  if (!code) return new NextResponse("Попробуй ещё раз через минуту.", { status: 503 });

  const callback = new URL(`http://127.0.0.1:${request.port}/launcher/account`);
  callback.search = new URLSearchParams({ code, state: request.challenge }).toString();
  return NextResponse.redirect(callback, {
    status: 303,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
