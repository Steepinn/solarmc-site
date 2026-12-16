import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const mime: Record<string, string> = {
  ".conf": "text/plain; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

export async function snapshotFile(parts: string[], method: string) {
  if (process.env.MAP_PREFER_LIVE === "true") return null;
  const root = path.resolve(".map-snapshot");
  if (!(await stat(path.join(root, "settings.json")).catch(() => null))?.isFile()) return null;

  if (parts.some((part) => !/^[\w.-]+$/.test(part) || part === "." || part === "..")) {
    return new Response(null, { status: 404 });
  }

  const file = path.join(root, ...(parts.length ? parts : ["index.html"]));
  const headers = new Headers({
    "Content-Type": mime[path.extname(file)] ?? "application/octet-stream",
  });
  for (const candidate of [file, file + ".gz"]) {
    try {
      const info = await stat(candidate);
      if (!info.isFile()) continue;
      if (candidate !== file) headers.set("Content-Encoding", "gzip");
      const data = method === "HEAD" ? null : new Uint8Array(await readFile(candidate));
      return new Response(data, { headers });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return new Response(null, { status: 404 });
}
