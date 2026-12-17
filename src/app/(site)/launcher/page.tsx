import { Download } from "lucide-react";
import Link from "next/link";
import { ContentCard, PageShell } from "@/components/page-shell";
import { launcherBuild, launcherReleasePage } from "@/config/launcher";
import { getLauncherRelease } from "@/lib/launcher-release";

export const metadata = { title: "Лаунчер" };
export const dynamic = "force-dynamic";

export default async function LauncherPage() {
  const release = await getLauncherRelease();

  return (
    <PageShell
      title="Лаунчер"
      eyebrow="Скачать"
      description="Скачай Solar Launcher для Windows, чтобы играть на SolarMC."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <ContentCard className="flex flex-col gap-4 transition-[border-color,box-shadow] hover:border-solar-gold/40">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-solar-gold">
              {launcherBuild.platform}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
              {launcherBuild.title} {release?.version}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {launcherBuild.description}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Сборка SolarMC для Minecraft Java {launcherBuild.minecraftVersion}.
            </p>
          </div>
          <a
            href={release?.installerUrl ?? launcherReleasePage}
            className="btn-primary inline-flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Download className="size-4" aria-hidden />
            {release ? "Скачать" : "Открыть релиз на GitHub"}
          </a>
        </ContentCard>
      </div>

      <ContentCard className="mt-4">
        <p className="text-sm text-muted-foreground">
          После установки запускай сервер из лаунчера — он подставит адрес сам. Нужна проходка —{" "}
          <Link
            href="/applications"
            className="font-semibold text-solar-gold underline-offset-2 hover:underline"
          >
            подай заявку
          </Link>
          . Гайд по модам:{" "}
          <Link
            href="/docs/mods/client-mods"
            className="font-semibold text-solar-gold underline-offset-2 hover:underline"
          >
            клиентские моды
          </Link>
          .
        </p>
      </ContentCard>
    </PageShell>
  );
}
