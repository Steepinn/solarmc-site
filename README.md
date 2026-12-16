# SolarMC Website

Сайт Minecraft-сервера **SolarMC** — клон структуры [flowerymc.space](https://flowerymc.space/) с фирменной жёлто-янтарной палитрой.

## Запуск

```bash
npm install
npm run dev
```

Открой [http://localhost:3000](http://localhost:3000).

## Структура

| Раздел | Путь |
|--------|------|
| Главная | `/` |
| Вики | `/docs/welcome` |
| Карта | `/map` |
| Статус | `/status` |
| Магазин | `/wallet` |
| Города | `/cities` |
| Ивенты | `/events` |
| Суды | `/courts` |
| Баны | `/bans` |
| Команда | `/team` |
| Профиль | `/profile` |
| Discord auth | `/auth/discord` |

## Настройка

Ссылки и навигация — в `src/config/site.ts`. Адрес Minecraft-сервера для бэкенда — в `.env` / `bot-sync.json`.

### Карта и достижения

- На Render доступен снимок BlueMap. Команда `python console/publish-site-data.py map` публикует новую копию. Запиши напечатанные URL и SHA-256 в `src/config/map-snapshot.json` перед выкладкой. Для прямого подключения задай `MAP_PREFER_LIVE=true` и доступный из Render адрес BlueMap в `MAP_UPSTREAM`.
- Игровой хост каждые две минуты проверяет изменения в сохранениях и обновляет публичную выгрузку достижений. Сайт отображает её при отсутствии прямого подключения.
- Для общей файловой системы задай `MINECRAFT_SERVER_PATH`. Для отдельного хоста запусти `python console/serve-site-advancements.py` в серверной сборке с `MINECRAFT_ADVANCEMENTS_TOKEN`.
- Опубликуй порт 8111 через HTTPS-прокси на хосте Minecraft. В Render задай его базовый HTTPS-адрес как `MINECRAFT_ADVANCEMENTS_URL` и передай тот же токен через секрет `MINECRAFT_ADVANCEMENTS_TOKEN`. Сервис читает сохранения при запросе. Новое достижение появляется на сайте после сохранения Minecraft.

## Что дальше

- Discord OAuth2 (CLIENT_ID / SECRET в `.env`)
- API для статуса, городов, банов
- Реальные скриншоты в галерею
- BlueMap iframe на `/map`
