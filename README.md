# Bragunskiy Drift — онлайн

В репозитории сохранена исходная игра `index.html`. Для общего онлайн-режима добавлены `server.js` и `package.json`.

## Публикация на Render

Важно: онлайн-режим требует **Web Service**, а не Static Site.

1. В Render открой **New + → Web Service**.
2. Подключи GitHub-репозиторий `agiay05/bragunskiy_drift`.
3. Укажи:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Нажми **Create Web Service** и дождись завершения Deploy.
5. Проверь адрес `https://ТВОЙ-АДРЕС.onrender.com/healthz`. Должен появиться JSON с `"ok":true`.

После публикации открой адрес Web Service на двух устройствах/в двух браузерах, нажми «ЕХАТЬ» в обоих окнах и проверь появление второй машины.

Существующий Static Site можно оставить; Web Service будет отдельным сервисом. Пока Web Service не создан и не опубликован, текущая ссылка игры не получит онлайн-режим.
