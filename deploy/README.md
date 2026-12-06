# Планер в Telegram на VPS

Конфигурация рассчитана на Linux с systemd. Caddy раздаёт `dist/` по HTTPS, а `/api/*` передаёт в Fastify на `127.0.0.1:4174`. SQLite хранится в `/var/lib/kaban-doska`. Тот же процесс запускает регулярные задачи и отправляет утреннюю сводку.

Доска общая для аккаунтов из `TELEGRAM_CHAT_IDS`. Сервер проверяет подпись и срок действия `initData`. Каждый участник получает сводку со своими назначенными задачами и общими тратами. Имя в списке исполнителей берётся из подписанных данных после первого входа. Если прошло больше 24 часов, откройте приложение заново из Telegram.

## 1. Подготовьте VPS и адрес

- Установите [Node.js 24 LTS](https://nodejs.org/en/download/archive/v24), Yarn из `package.json` через [Corepack](https://github.com/nodejs/corepack#manual-installs) и [Caddy](https://caddyserver.com/docs/install). Системный сервис использует `/usr/bin/node`. Если Node установлен в другом месте, укажите его абсолютный путь в `ExecStart`.
- В Duck DNS задайте для `szkanban.duckdns.org` публичный IPv4 VPS `209.164.0.41`. Сверьте результат `dig +short szkanban.duckdns.org A` перед запуском Caddy. Проверьте доступность TCP-портов 80 и 443 для Caddy. Порт 4174 оставьте на loopback. [Автоматический HTTPS в Caddy](https://caddyserver.com/docs/automatic-https)
- Если на VPS уже есть HTTPS-прокси, настройте его для этого хоста с теми же маршрутами. Команды для Caddy ниже относятся к VPS, где HTTPS обслуживает Caddy.

## 2. Соберите проект

После публикации изменений Mini App выполните на VPS из-под пользователя с доступом к репозиторию:

```bash
sudo install -d -o "$USER" -m 755 /srv/kaban-doska
git clone https://github.com/szmitrukevich/kaban-doska.git /srv/kaban-doska
cd /srv/kaban-doska
corepack yarn install --immutable
corepack yarn build
```

Для приватного репозитория понадобится доступ на чтение, например [GitHub deploy key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys#deploy-keys) и SSH-адрес репозитория.

## 3. Настройте бота и службу

Оба участника открывают личный чат с [@sz_kaban_doska_bot](https://t.me/sz_kaban_doska_bot) и отправляют `/start`. Получите их ID через [getUpdates](https://core.telegram.org/bots/api#getupdates) по инструкции в [основном README](../README.md#утренняя-сводка-в-telegram).

При первой установке создайте служебного пользователя и файл настроек.

```bash
sudo useradd --system --user-group --shell /usr/sbin/nologin planner
sudo install -m 600 deploy/telegram.env.example /etc/kaban-doska.env
sudoedit /etc/kaban-doska.env
```

Впишите в файл `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_IDS` через запятую, например `TELEGRAM_CHAT_IDS=123456789,987654321`. Если раньше был указан `TELEGRAM_CHAT_ID`, оставьте его и включите в новый список. Так старые назначения «Локальному пользователю» продолжат попадать в сводку этого аккаунта. При запуске сервис создаст каталог для SQLite.

```bash
sudo install -m 644 deploy/kaban-doska.service /etc/systemd/system/kaban-doska.service
sudo systemctl daemon-reload
sudo systemctl enable --now kaban-doska
sudo journalctl -u kaban-doska -n 40 --no-pager
```

## 4. Подключите HTTPS и Mini App

Добавьте в `/etc/caddy/Caddyfile` блок из [Caddyfile.example](./Caddyfile.example) для `szkanban.duckdns.org`.

```bash
sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
sudo systemctl reload caddy
```

Откройте `https://szkanban.duckdns.org/`. Запрос `curl -i https://szkanban.duckdns.org/api/assignees` из обычного терминала должен вернуть `401`. Оба приглашённых пользователя должны увидеть одну доску при запуске Mini App.

В [@BotFather](https://t.me/BotFather) вызовите `/setmenubutton` и выберите `@sz_kaban_doska_bot`. Укажите `Планер` и `https://szkanban.duckdns.org/`. Проверьте кнопку в чате с ботом. При желании настройте также **Main Mini App** в профиле бота. Для меню и исходящих сводок достаточно этих настроек и запущенной службы. [Документация Telegram](https://core.telegram.org/bots/webapps#launching-mini-apps-from-the-menu-button)

## Обновление и данные

Обновляйте код из Git и пересобирайте `dist/` на VPS. После обновления перезапускайте `kaban-doska`. База хранится вне репозитория и остаётся на месте между обновлениями.

Если нужно перенести задачи с локального компьютера, сначала сделайте резервную копию SQLite через SQLite Backup API или команду `.backup`. Восстанавливайте её при остановленной службе и проверьте владельца `planner:planner` и права файла. При обновлении и резервном копировании сохраняйте каталог базы отдельно от `dist/`.
