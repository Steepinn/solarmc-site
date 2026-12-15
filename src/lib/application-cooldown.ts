import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const directory = path.join(process.env.SOLAR_DATA_DIR || path.join(process.cwd(), "data"), "application-cooldown-resets");

export function isDiscordId(id: string) {
  return /^\d{17,20}$/.test(id);
}

export async function resetApplicationCooldown(id: string) {
  if (!isDiscordId(id)) throw new Error("Invalid Discord ID");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, id), new Date().toISOString());
}

export async function getApplicationCooldownReset(id: string) {
  if (!isDiscordId(id)) return 0;
  try {
    return Date.parse(await readFile(path.join(directory, id), "utf8")) || 0;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
}
