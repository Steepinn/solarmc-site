import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { SessionUser } from "./types";

export type CourtCase = {
  id: string;
  claimantId: string;
  claimant: string;
  respondentId: string;
  respondent: string;
  subject: string;
  claim: string;
  hearing?: { at: string; location: string };
  verdict?: { text: string; judge: string; at: string };
  decision?: { kind: "cancelled" | "rejected"; reason: string };
  createdAt: string;
};

const file = path.join(process.env.SOLAR_DATA_DIR || path.join(process.cwd(), "data"), "courts.json");
let writes = Promise.resolve();

export function canJudge(user: SessionUser) {
  return Boolean(user.projectRoles?.some(({ key }) => key === "judge" || key === "supreme_judge"));
}

export function canModerateCourt(user: SessionUser) {
  return user.isAdmin || canJudge(user);
}

export async function readCases(): Promise<CourtCase[]> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export function saveCase(update: (cases: CourtCase[]) => void) {
  const operation = writes.then(async () => {
    const cases = await readCases();
    update(cases);
    await mkdir(path.dirname(file), { recursive: true });
    const temporary = file + "." + randomUUID() + ".tmp";
    await writeFile(temporary, JSON.stringify(cases, null, 2));
    await rename(temporary, file);
  });
  writes = operation.catch(() => {});
  return operation;
}
