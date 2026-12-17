import { getSession } from "@/lib/auth";
import { launcherRequestQuery, readLauncherRequest } from "@/lib/launcher-website";

export const metadata = { title: "Вход в Solar Launcher", referrer: "strict-origin" };

export default async function LauncherAccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const request = readLauncherRequest({
    get: (key) => typeof params[key] === "string" ? params[key] : null,
  });
  const session = request ? await getSession() : null;

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center gap-5 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Вход в Solar Launcher</h1>
      {!request ? (
        <p>Открой эту страницу кнопкой «Войти через сайт» в лаунчере.</p>
      ) : (
        <>
          {params.error === "discord" && <p role="alert">Вход через Discord не завершён. Попробуй ещё раз.</p>}
          {session && (
            <form action="/api/launcher/website" method="post" className="flex flex-col items-start gap-4">
              <input type="hidden" name="challenge" value={request.challenge} />
              <input type="hidden" name="port" value={request.port} />
              <p>Подтверди вход в лаунчер как <strong>@{session.username}</strong>.</p>
              <p className="text-sm text-muted-foreground">Лаунчер откроет игровой профиль, привязанный к этому Discord.</p>
              <button type="submit" className="btn-primary px-6 py-3">Подтвердить вход</button>
            </form>
          )}
          <a href={`/api/launcher/website?${launcherRequestQuery(request)}`} className="w-fit underline underline-offset-4">
            {session ? "Войти другим аккаунтом Discord" : "Войти на сайт через Discord"}
          </a>
        </>
      )}
    </main>
  );
}
