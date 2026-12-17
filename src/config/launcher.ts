export type LauncherBuild = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  file: string;
  hint: string;
};

export const launcherBuilds: LauncherBuild[] = [
  {
    id: "windows",
    title: "Solar Launcher",
    subtitle: "Windows",
    description: "Установи лаунчер, войди в аккаунт Solar и запусти игру.",
    file: "https://github.com/Steepinn/solar-s3-client/releases/download/solar-launcher/SolarSetup.exe",
    hint: "Сборка SolarMC для Minecraft Java 1.21.1.",
  },
];
