# Безопасность и защита от DDoS

Сайт — статическая сборка (Vite + React), без бэкенда, форм и API.
Это уже сильно снижает поверхность атаки: нет базы данных, нет исполняемого кода на сервере,
нет пользовательских данных. Остаются три вещи: заголовки безопасности,
защита от накрутки трафика (DDoS) и лимит на расходы у хостинга.

## Что уже сделано в репозитории

| Где | Что |
| --- | --- |
| `vite.config.js` | В production-сборку автоматически добавляется `<meta http-equiv="Content-Security-Policy">` и `referrer` |
| `public/_headers` | Заголовки безопасности + кэш для Netlify, Cloudflare Pages и совместимых хостов |
| `public/.htaccess` | То же для Apache/shared-хостинга, запрет листингов, лимит времени чтения запроса |
| `index.html` | Нет сторонних скриптов, аналитики и iframe — только локальный бандл, GSAP/three и Google Fonts |

Содержимое CSP продублировано в трёх местах намеренно (разные хосты читают разные файлы).
**При изменении CSP правь все три файла одинаково.**
Единственное отличие: в `<meta>` нет `frame-ancestors` — браузер её там игнорирует
и пишет ошибку в консоль. Запрет встраивания сайта в iframe даёт заголовок
`X-Frame-Options` и `frame-ancestors` из `_headers` / `.htaccess`.

### Что даёт CSP

- `script-src 'self'` — нельзя внедрить чужой скрипт (XSS-пейлоад не выполнится);
- `object-src 'none'`, `frame-src 'none'`, `frame-ancestors 'none'` (в заголовках) — нельзя встроить сайт в iframe (кликджекинг) и нельзя подгрузить плагины;
- `form-action 'self'` — данные нельзя отправить на чужой адрес;
- `base-uri 'self'` — нельзя подменить базовый URL;
- `upgrade-insecure-requests` — браузер сам переводит http-запросы на https.

## Что нужно сделать при публикации (обязательно)

Заголовки из `_headers` / `.htaccess` работают, только если хостинг их действительно отдаёт.
DDoS-защита **не может** быть во фронтенде — её делает CDN/провайдер.

### 1. Cloudflare (бесплатно, закрывает и DDoS, и WAF)

1. Добавить домен в Cloudflare, переключить NS у регистратора.
2. DNS-записи сделать **Proxied** (оранжевая тучка) — origin-IP скрыт.
3. SSL/TLS → режим **Full (strict)**, включить «Always Use HTTPS».
4. Security → **Bot Fight Mode** = On.
5. Security → WAF → **Managed Rules** = On.
6. Security → **Rate limiting**: правило
   - если запросов с одного IP больше **60 в минуту** на путь `/` или `/*` → **Block** на 10 минут;
   - отдельное правило для `/assets/*`, `/fonts/*`: 300/мин, действие Block (или Managed Challenge).
7. Security → Settings → Security Level = **Medium**. При атаке — **I'm under attack**.
8. Rules → Cache Rules: `*.js`, `*.css`, `*.woff2`, `/assets/*` → **Cache Everything**, Edge TTL 1 год.
9. Speed → Brotli = On.
10. (Опционально) Turnstile не нужен: на сайте нет форм и API.

Бесплатный тариф Cloudflare не имеет лимита на «съеденный» трафик и поглощает
объёмные L3/L4-атаки — для этого сайта этого достаточно.

### 2. Если хостинг без Cloudflare

- **Netlify / Vercel / Cloudflare Pages** — CDN и базовая защита уже включены; у Netlify/Vercel
  в настройках включить «DDoS protection» / платные WAF-правила, если важно.
- **VPS / nginx** — поставить Cloudflare перед сервером и закрыть прямой доступ к IP
  файрволом (только порты 80/443 от Cloudflare), плюс лимиты:

```nginx
# http-блок
limit_req_zone $binary_remote_addr zone=site:10m rate=30r/m;
limit_conn_zone $binary_remote_addr zone=conn:10m;
client_max_body_size 1m;          # форм нет — большие тела не нужны
server_tokens off;

server {
  listen 443 ssl http2;
  server_name example.com;

  limit_req zone=site burst=20 nodelay;
  limit_conn conn 10;

  # статика с хэшем — кэшируется браузером и CDN
  location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    limit_req off;                 # не считаем ассеты за атаку
  }

  location / {
    try_files $uri /index.html;
  }
}
```

- На уровне ОС: `sysctl -w net.ipv4.tcp_syncookies=1`, `net.ipv4.tcp_max_syn_backlog=4096`,
  `ufw`/`iptables` + `fail2ban` для ssh.

### 3. Проверка

```bash
curl -I https://example.com
curl -s https://example.com | grep -o 'Content-Security-Policy[^>]*'
```

Ожидаемо: `content-security-policy`, `x-content-type-options: nosniff`,
`x-frame-options: DENY`, `strict-transport-security`, `referrer-policy`.
Дополнительно прогнать сайт через securityheaders.com (цель — A/A+) и
observatory.mozilla.org.

В консоли браузера после деплоя **не должно быть** ошибок `Refused to ...`
— если появились, значит CSP блокирует нужный ресурс: добавь его домен в
`style-src`/`font-src`/`img-src` в трёх файлах сразу.

## Ограничения

- CSP и заголовки не спасают от объёмной атаки — трафик всё равно должен гасить CDN.
- Не добавлять сторонние скрипты «для защиты» (анти-DDoS-виджеты, счётчики) — они наоборот
  увеличивают поверхность атаки и ломают CSP.
- `unsafe-inline` в `style-src` нужен из-за инлайн-стилей React/GSAP; для скриптов его нет.
- Google Fonts — единственный внешний ресурс. Если нужна полная приватность,
  шрифты можно положить в `public/fonts` и убрать `fonts.googleapis.com`/`fonts.gstatic.com`
  из CSP (сейчас это не требуется).
