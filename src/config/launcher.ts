const launcherRepository = "Steepinn/solar-s3-client";
const launcherReleases = `https://github.com/${launcherRepository}/releases`;

export const launcherReleasePage = `${launcherReleases}/tag/solar-launcher`;
export const launcherManifestUrl =
  `https://raw.githubusercontent.com/${launcherRepository}/main/distribution/launcher_version.json`;

export const launcherBuild = {
  title: "Solar Launcher",
  platform: "Windows",
  minecraftVersion: "1.21.1",
  description: "Установи лаунчер, войди в аккаунт Solar и запусти игру.",
};

export function launcherInstallerUrl(version: string) {
  return `${launcherReleases}/download/solar-launcher/SolarSetup-${version}.exe`;
}
