import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Политика безопасности. Добавляется только в production-сборку:
// в dev она сломала бы HMR и инлайн-скрипты Vite.
// Должна совпадать с Content-Security-Policy в public/_headers и public/.htaccess,
// кроме frame-ancestors: браузер игнорирует её в <meta>, поэтому она только в заголовках.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

function securityTags() {
  return {
    name: "security-tags",
    apply: "build",
    transformIndexHtml(html) {
      return {
        html,
        tags: [
          {
            tag: "meta",
            attrs: { "http-equiv": "Content-Security-Policy", content: CSP },
            injectTo: "head-prepend",
          },
          {
            tag: "meta",
            attrs: {
              name: "referrer",
              content: "strict-origin-when-cross-origin",
            },
            injectTo: "head",
          },
        ],
      };
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), securityTags()],
});
