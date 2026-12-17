import { createHash, randomBytes } from "node:crypto";

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
export const LAUNCHER_OAUTH_COOKIE = "solar_launcher_oauth";
export const LAUNCHER_OAUTH_PREFIX = "launcher-website:";
export const LAUNCHER_WEBSITE_PATH = "/launcher/account";

export type LauncherRequest = { challenge: string; port: string };

export function readLauncherRequest(params: Pick<URLSearchParams, "get">): LauncherRequest | null {
  const challenge = params.get("challenge");
  const port = params.get("port");
  if (!challenge || !TOKEN.test(challenge) || !port || !/^[0-9]{4,5}$/.test(port)) return null;
  if (Number(port) < 1024 || Number(port) > 65535) return null;
  return { challenge, port };
}

export function launcherRequestQuery(request: LauncherRequest) {
  return new URLSearchParams(request).toString();
}

type Grant = { challenge: string; discordId: string; nick?: string | null; expires: number };
const shared = globalThis as typeof globalThis & { solarLauncherGrants?: Map<string, Grant> };
const grants = shared.solarLauncherGrants ??= new Map<string, Grant>();

export function issueLauncherCode(request: LauncherRequest, discordId: string, nick?: string | null) {
  const now = Date.now();
  for (const [code, grant] of grants) {
    if (grant.expires <= now) grants.delete(code);
  }
  if (grants.size >= 1000) return null;
  const code = randomBytes(32).toString("base64url");
  grants.set(code, { challenge: request.challenge, discordId, nick, expires: now + 60_000 });
  return code;
}

export function redeemLauncherCode(code: unknown, verifier: unknown) {
  if (typeof code !== "string" || !TOKEN.test(code) || typeof verifier !== "string" || !TOKEN.test(verifier)) {
    return null;
  }
  const grant = grants.get(code);
  if (!grant) return null;
  if (grant.expires <= Date.now()) {
    grants.delete(code);
    return null;
  }
  if (createHash("sha256").update(verifier).digest("base64url") !== grant.challenge) return null;
  grants.delete(code);
  return { discordId: grant.discordId, nick: grant.nick };
}
