import { launcherInstallerUrl, launcherManifestUrl } from "@/config/launcher";

export async function getLauncherRelease() {
  try {
    const response = await fetch(launcherManifestUrl, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return null;

    const manifest: { version?: unknown; download_url?: unknown } | null =
      await response.json();
    const version = manifest?.version;
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version)) {
      return null;
    }

    const installerUrl = launcherInstallerUrl(version);
    if (manifest?.download_url !== installerUrl) return null;
    return { version, installerUrl };
  } catch {
    return null;
  }
}
