import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";

if (process.env.RENDER !== "true" && process.env.SOLAR_FETCH_MAP !== "1") process.exit(0);

const asset = JSON.parse(await readFile("src/config/map-snapshot.json", "utf8"));
const destination = ".map-snapshot";
const cached = await readFile(path.join(destination, ".sha256"), "utf8").catch(() => "");
if (cached === asset.sha256) process.exit(0);

const temporary = await mkdtemp(".map-download-");
try {
  const response = await fetch(asset.url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok || !response.body) throw new Error(`BlueMap download HTTP ${response.status}`);
  const archive = path.join(temporary, "map.tar");
  await pipeline(response.body, createWriteStream(archive));

  const hash = createHash("sha256");
  for await (const bytes of createReadStream(archive)) hash.update(bytes);
  if (hash.digest("hex") !== asset.sha256) throw new Error("BlueMap SHA-256 mismatch");

  const extracted = path.join(temporary, "web");
  await mkdir(extracted);
  const unpack = spawnSync("tar", ["-xf", archive, "-C", extracted], { stdio: "inherit" });
  if (unpack.status !== 0) throw new Error("BlueMap extraction failed");
  await writeFile(path.join(extracted, ".sha256"), asset.sha256);
  await rm(destination, { recursive: true, force: true });
  await rename(extracted, destination);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
