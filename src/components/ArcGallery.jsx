import { useEffect, useRef } from "react";

/*
 * Arc Gallery — бесконечная WebGL-карусель (по мотивам Arc Gallery от ReactHive, MIT).
 * Скролл/перетаскивание с инерцией: чем быстрее движется, тем панель в центре
 * больше и ближе, остальные проседают. Изображения при движении разъезжаются
 * на RGB-фрагменты. Круглая кнопка следует за курсором.
 * Адаптация под монохром-тему: фото переводятся в ч/б прямо в шейдере.
 */

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uBend;
uniform float uDist;
uniform float uReveal;
out vec2 vUv;
out float vBack;
void main() {
  // Панель в пикселях экрана, от середины; пока «въезжает» — поднимается на место
  vec2 p = uCenter + aPos * uSize + vec2(0.0, (1.0 - uReveal) * uSize.y * 0.22);
  // Прилив в середине экрана: панель, проходя центр, разбухает (~10%),
  // остальная лента слегка проседает. uBend следует за скоростью — в покое ряд плоский.
  float nx = p.x / (uView.x * 0.5);
  float g = exp(-pow(nx / 0.5, 2.0));
  float z = uBend * uDist * (0.2 * g - 0.1);
  float s = uDist / (uDist - z);
  gl_Position = vec4(p.x * s / (uView.x * 0.5), -p.y * s / (uView.y * 0.5), 0.0, 1.0);
  vUv = aPos + 0.5;
  vBack = clamp(-z / (uDist * 0.2), 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D uText;
uniform sampler2D uPhoto;
uniform vec2 uSize;
uniform vec4 uImg;
uniform float uRadius;
uniform float uPhotoAspect;
uniform float uPar;
uniform float uSplit;
uniform float uReveal;
uniform float uFit;
in vec2 vUv;
in float vBack;
out vec4 o;

// Фото, вписанное в рамку, сдвигается параллаксом.
// uFit — запас «зума»: 1.38 для фото (место под параллакс),
// 1.0 для карточек-постеров — текстура maps 1:1, без обрезки.
vec2 photoUv(vec2 local) {
  float rect = uImg.z / uImg.w;
  vec2 fit = rect > uPhotoAspect ? vec2(1.0, uPhotoAspect / rect) : vec2(rect / uPhotoAspect, 1.0);
  fit /= uFit;
  return (local - 0.5) * fit + 0.5 + vec2(uPar * (1.0 - fit.x) * 0.5, 0.0);
}

void main() {
  // Появление: панель вытирается снизу вверх с мягким краем
  float edge = 1.0 - uReveal * 1.12;
  float shown = smoothstep(edge - 0.06, edge + 0.06, vUv.y);
  if (shown <= 0.0) discard;
  vec2 split = vec2(uSplit, 0.0);

  // Заголовок и подпись (текстовая текстура) — каналы разъезжаются при движении
  vec4 tc = texture(uText, vUv);
  vec4 text = vec4(texture(uText, vUv + split).r, tc.g, texture(uText, vUv - split).b, tc.a);
  text.a = max(text.a, max(text.r, text.b));

  // Фото внутри скруглённой рамки
  vec2 px = vUv * uSize;
  vec2 hs = uImg.zw * 0.5;
  vec2 q = abs(px - (uImg.xy + hs)) - hs + uRadius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float inside = 1.0 - smoothstep(-0.75, 0.75, d);
  vec2 local = (px - uImg.xy) / uImg.zw;
  vec2 puv = photoUv(local);
  vec3 photo = vec3(
    texture(uPhoto, puv + split * 1.4).r,
    texture(uPhoto, puv).g,
    texture(uPhoto, puv - split * 1.4).b
  );
  // Монохром-тема сайта: фото в градациях серого
  float lum = dot(photo, vec3(0.299, 0.587, 0.114));
  photo = vec3(lum);

  vec4 col = vec4(photo, 1.0) * inside + text * (1.0 - inside);
  // Далекие края дуги чуть притемняются
  col.rgb *= 1.0 - vBack * 0.3;
  o = col * shown;
}`;

const SCREEN_INSET = 24; // небольшой отступ ленты от краёв экрана, px

export default function ArcGallery({
  items,
  curve = 1,
  split = 1,
  parallax = 1,
  ratio = 1.48,
  accent = "#9db4ff",
  ink = "rgba(255,255,255,0.7)",
  titleWeight = 500,
  captionWeight = 400,
  termCards = false, // режим «понятий»: чёрные карточки с термином, без фото и подписей
  cursor,
  children,
  className = "",
}) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const paramsRef = useRef({ curve, split, parallax });

  useEffect(() => {
    paramsRef.current = { curve, split, parallax };
  });

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const cursorEl = host.querySelector("[data-cursor]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
    if (!gl) return;

    const count = items.length;

    // --- программа и сетка панели ---
    const shader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("ArcGallery shader:", gl.getShaderInfoLog(sh));
      }
      return sh;
    };
    const vs = shader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    const COLS = 48;
    const ROWS = 6;
    const verts = [];
    for (let r = 0; r <= ROWS; r++) {
      for (let c = 0; c <= COLS; c++) verts.push(c / COLS - 0.5, r / ROWS - 0.5);
    }
    const indices = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const a = r * (COLS + 1) + c;
        indices.push(a, a + 1, a + COLS + 1, a + 1, a + COLS + 2, a + COLS + 1);
      }
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vertBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const u = (name) => gl.getUniformLocation(program, name);
    const loc = {
      view: u("uView"),
      center: u("uCenter"),
      size: u("uSize"),
      bend: u("uBend"),
      dist: u("uDist"),
      split: u("uSplit"),
      reveal: u("uReveal"),
      text: u("uText"),
      photo: u("uPhoto"),
      img: u("uImg"),
      radius: u("uRadius"),
      aspect: u("uPhotoAspect"),
      par: u("uPar"),
      fit: u("uFit"),
    };

    // --- текстуры ---
    const photos = items.map((item) => {
      if (termCards || !item.image) {
        return { complete: false, naturalWidth: 0 }; // заглушка вместо фото
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.src = item.image;
      return img;
    });
    const textTexs = items.map(() => gl.createTexture());
    const photoTexs = items.map(() => gl.createTexture());
    let dead = false;

    const upload = (i) => {
      if (termCards) {
        // Режим «понятий»: карточка-постер — тёмная плашка с точечным паттерном,
        // тонкая рамка, индекс, термин (Space Grotesk) и подпись моношрифтом.
        const w = Math.round(L.img * dpr * ratio);
        const h = Math.round(L.img * dpr);
        if (!w || !h) return;
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        const cx = cv.getContext("2d");
        const mono = `"Consolas", "SF Mono", Menlo, monospace`;

        // фон чуть темнее секции — карточка отделяется от фона
        cx.fillStyle = "#0a0a0a";
        cx.fillRect(0, 0, w, h);

        // точечный паттерн — как «стол» в разделе работ
        const step = 22 * dpr;
        cx.fillStyle = "rgba(255,255,255,0.05)";
        for (let y = step / 2; y < h; y += step) {
          for (let x = step / 2; x < w; x += step) {
            cx.beginPath();
            cx.arc(x, y, 1.1 * dpr, 0, Math.PI * 2);
            cx.fill();
          }
        }

        // тонкая рамка со скруглением под клип шейдера
        const r = 10 * dpr;
        const pad = w * 0.04;
        cx.strokeStyle = "rgba(255,255,255,0.28)";
        cx.lineWidth = 1 * dpr;
        cx.beginPath();
        if (cx.roundRect) {
          cx.roundRect(0.5 * dpr, 0.5 * dpr, w - 1 * dpr, h - 1 * dpr, r);
        } else {
          cx.rect(0.5 * dpr, 0.5 * dpr, w - 1 * dpr, h - 1 * dpr);
        }
        cx.stroke();

        // блик по верхнему краю — глубина, как у стеклянных папок
        cx.strokeStyle = "rgba(255,255,255,0.5)";
        cx.beginPath();
        cx.moveTo(r, 0.75 * dpr);
        cx.lineTo(w * 0.42, 0.75 * dpr);
        cx.stroke();

        // строка-шапка: индекс + линия-разделитель
        const idxPx = Math.max(11 * dpr, h * 0.03);
        cx.textBaseline = "alphabetic";
        cx.textAlign = "left";
        cx.fillStyle = "rgba(255,255,255,0.55)";
        cx.font = `500 ${idxPx}px ${mono}`;
        const indexText = `${String(i + 1).padStart(2, "0")} / ${String(
          items.length
        ).padStart(2, "0")}`;
        cx.fillText(indexText, pad, pad + idxPx);
        const idxW = cx.measureText(indexText).width;
        cx.strokeStyle = "rgba(255,255,255,0.15)";
        cx.beginPath();
        cx.moveTo(pad + idxW + 10 * dpr, pad + idxPx * 0.75);
        cx.lineTo(w - pad, pad + idxPx * 0.75);
        cx.stroke();

        // термин крупно, слева — заполняет карточку, пустоты не остаётся
        cx.fillStyle = "#ffffff";
        let fs = h * 0.5;
        for (;;) {
          cx.font = `600 ${fs}px "Space Grotesk", "Inter", sans-serif`;
          if (cx.measureText(items[i].title).width <= w - 2 * pad || fs < h * 0.06) break;
          fs *= 0.92;
        }
        cx.fillText(items[i].title, pad, h * 0.56);

        // идеограмма вместо подписи — в правом нижнем углу
        const glyph = items[i].glyph;
        if (glyph) {
          cx.strokeStyle = "rgba(255,255,255,0.5)";
          cx.fillStyle = "rgba(255,255,255,0.5)";
          if (glyph === "react") {
            // «атом» — три орбиты и ядро
            const s = h * 0.24;
            const gx = w - pad - s * 0.5;
            const gy = h - pad - s * 0.5;
            cx.lineWidth = Math.max(1, s * 0.06);
            for (let k = 0; k < 3; k++) {
              cx.beginPath();
              cx.ellipse(gx, gy, s * 0.5, s * 0.19, (k * Math.PI) / 3, 0, Math.PI * 2);
              cx.stroke();
            }
            cx.beginPath();
            cx.arc(gx, gy, s * 0.09, 0, Math.PI * 2);
            cx.fill();
          } else if (glyph === "git") {
            // мини-граф ветвлений
            const s = h * 0.26;
            const gx = w - pad - s;
            const gy = h - pad - s;
            cx.lineWidth = Math.max(1, s * 0.07);
            cx.beginPath();
            cx.moveTo(gx + s * 0.2, gy + s * 0.9);
            cx.lineTo(gx + s * 0.2, gy + s * 0.1);
            cx.moveTo(gx + s * 0.2, gy + s * 0.6);
            cx.lineTo(gx + s * 0.8, gy + s * 0.35);
            cx.lineTo(gx + s * 0.8, gy + s * 0.1);
            cx.stroke();
            const dot = (x, y) => {
              cx.beginPath();
              cx.arc(x, y, s * 0.09, 0, Math.PI * 2);
              cx.fill();
            };
            dot(gx + s * 0.2, gy + s * 0.9);
            dot(gx + s * 0.2, gy + s * 0.1);
            dot(gx + s * 0.8, gy + s * 0.1);
          } else {
            // текстовый глиф: </>, { }, {;}, λ, ≈, {T}
            const gs = h * 0.22;
            cx.textAlign = "right";
            cx.font = `500 ${gs}px ${mono}`;
            cx.fillText(glyph, w - pad, h - pad * 0.85);
            cx.textAlign = "left";
          }
        }

        gl.bindTexture(gl.TEXTURE_2D, photoTexs[i]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return;
      }
      const img = photos[i];
      if (dead || !img.complete || !img.naturalWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, photoTexs[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    // Текст (заголовок + подпись) рисуется в 2d-канвас и грузится текстурой
    const fontFamily = getComputedStyle(host).fontFamily;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let L = { w: 0, h: 0, img: 0, top: 0, name: 0, cap: 0, wrap: 0 };
    let gap = 0;
    let stripOffset = 0; // смещение центра полосы от центра секции

    const paintText = (i) => {
      if (dead) return;
      // В режиме «понятий» текстовой текстуры нет — заливаем прозрачную,
      // иначе шейдер рисует область ВНЕ скругления непрозрачным чёрным
      // (пустая текстура в WebGL сэмплится как чёрная) — углы выглядят квадратными.
      if (termCards) {
        const px = document.createElement("canvas");
        px.width = 1;
        px.height = 1;
        gl.bindTexture(gl.TEXTURE_2D, textTexs[i]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return;
      }
      const item = items[i];
      const w = Math.round(L.w * dpr);
      const h = Math.round(L.h * dpr);
      if (!w || !h) return;
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const cx = cv.getContext("2d");

      const namePx = L.name * dpr;
      cx.font = `${titleWeight} ${namePx}px ${fontFamily}`;
      cx.fillStyle = accent;
      cx.textBaseline = "top";
      cx.fillText(item.title, 0, 0);

      const topPx = L.top * dpr;
      const imgPx = L.img * dpr;
      if (item.caption) {
        const capPx = L.cap * dpr;
        cx.font = `${captionWeight} ${capPx}px ${fontFamily}`;
        cx.fillStyle = ink;
        let line = "";
        let y = topPx + imgPx + capPx * 1.1;
        for (const word of item.caption.split(" ")) {
          const test = line ? `${line} ${word}` : word;
          if (cx.measureText(test).width > L.wrap * dpr && line) {
            cx.fillText(line, 0, y);
            line = word;
            y += capPx * 1.35;
          } else {
            line = test;
          }
        }
        if (line) cx.fillText(line, 0, y);
      }

      gl.bindTexture(gl.TEXTURE_2D, textTexs[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    const paintAll = () => items.forEach((_, i) => paintText(i));

    const layout = () => {
      W = host.clientWidth;
      H = host.clientHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);

      const phone = W < 640;
      const portrait = !phone && W < 1024 && H > W;
      // В режиме «понятий» ширина панели не зависит от высоты экрана —
      // секция сама подстраивается под карточку, а не наоборот
      const panelW = termCards
        ? phone
          ? Math.min(W * 0.8, 380)
          : portrait
          ? Math.min(W * 0.64, 560)
          : Math.min(W * 0.36, 600)
        : phone
        ? Math.min(W * 0.8, 380)
        : portrait
        ? Math.min(W * 0.64, 560)
        : Math.min(W * 0.36, 600, (H * 0.72) / (0.044 * 1.6 + 1 / ratio + 0.033 * 5.15));
      const name = Math.max(panelW * 0.044, 15);
      const cap = Math.max(panelW * 0.033, 13);
      const wrap = phone ? panelW * 0.92 : panelW * 0.66;
      const top = name * 1.6;
      const imgH = panelW / ratio;

      // Режим «понятий»: карточка занимает всю панель — без места под заголовок/подпись.
      // Секция плотная, но снизу — запас воздуха.
      if (termCards) {
        L = { w: panelW, h: imgH, img: imgH, top: 0, name: 0, cap: 0, wrap: panelW * 0.8 };
        gap = phone ? 14 : portrait ? 18 : 22;
        const padTop = 48;
        const padBottom = 128; // снизу свободного места побольше
        const denseH = Math.round(L.h + padTop + padBottom);
        if (host.style.height !== `${denseH}px`) host.style.height = `${denseH}px`;
        H = denseH;
        canvas.height = Math.round(H * dpr);
        stripOffset = (padTop - padBottom) / 2;
        // лента стартует почти от левого края экрана, с небольшим отступом
        stripEdge = Math.max(
          0,
          (W - L.w - 2 * SCREEN_INSET) / (2 * Math.max(1, L.w + gap))
        );
        if (!placed) {
          drag.off = stripEdge;
          placed = true;
        }
        paintAll();
        return;
      }

      L = {
        w: panelW,
        h: top + imgH + cap * (1.1 + 1.35 * 3),
        img: imgH,
        top,
        name,
        cap,
        wrap,
      };
      gap = phone ? 14 : portrait ? 18 : 22;
      stripOffset = H * 0.075; // в полноэкранном режиме полоса чуть ниже центра
      stripEdge = Math.max(
        0,
        (W - L.w - 2 * SCREEN_INSET) / (2 * Math.max(1, L.w + gap))
      );
      if (!placed) {
        drag.off = stripEdge;
        placed = true;
      }
      paintAll();
    };

    // --- физика и цикл кадров ---
    let raf = 0;
    let last = performance.now();
    let visible = true;
    let init = false;
    let stripEdge = 0; // отступ в «карточках»: лента начинается от края экрана
    let placed = false; // начальная позиция выставлена
    const pos = { x: 0, v: 0 }; // позиция ленты (пружина)
    const bend = { x: 0, v: 0 }; // изгиб дуги (пружина, следует за скоростью)
    const drag = { off: 0, vel: 0, down: false, x: 0, t: 0, v: 0, moved: 0, id: -1 };
    let startedAt = performance.now(); // момент «старта» появления
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, inside: false };
    let hover = -1;
    const hits = [];

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { curve: curveP, split: splitP } = paramsRef.current;
      const stride = L.w + gap;

      // инерция после броска
      if (!drag.down) {
        drag.off += drag.vel * dt;
        drag.vel *= Math.exp(-dt * 2.2);
      }
      // лента конечная: от левого края экрана до правого
      const target = Math.min(
        count - 1 - stripEdge,
        Math.max(stripEdge, drag.off)
      );
      if (!init) {
        pos.x = target;
        init = true;
      }

      // пружины мелкими шагами — стабильны на любом fps
      const steps = Math.ceil(dt / 0.008);
      for (let s = 0; s < steps; s++) {
        const h = dt / steps;
        pos.v += (34 * (target - pos.x) - 2 * Math.sqrt(34) * 0.95 * pos.v) * h;
        pos.x += pos.v * h;
        const bendIn = reduced ? 0 : Math.min(1.4, Math.abs(pos.v) * 0.55) * curveP;
        bend.v += (28 * (bendIn - bend.x) - 2 * Math.sqrt(28) * 0.8 * bend.v) * h;
        bend.x += bend.v * h;
      }

      const splitAmt = reduced ? 0 : clamp(pos.v * 0.0022, -0.008, 0.008) * splitP;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(loc.view, W, H);
      gl.uniform2f(loc.size, L.w, L.h);
      gl.uniform1f(loc.bend, bend.x);
      gl.uniform1f(loc.dist, Math.max(900, W * 1.1));
      gl.uniform1f(loc.split, splitAmt);
      gl.uniform1i(loc.text, 0);
      gl.uniform1i(loc.photo, 1);
      gl.uniform4f(loc.img, 0, L.top, L.w, L.img);
      gl.uniform1f(loc.radius, 10);
      // фото — с запасом под параллакс; карточки-постеры — ровно 1:1, без обрезки
      gl.uniform1f(loc.fit, termCards ? 1.0 : 1.38);

      const { parallax: parP } = paramsRef.current;
      const midY = stripOffset;
      hover = -1;
      hits.length = 0;
      let cursorMoved = false;
      const age = reduced ? 99 : (performance.now() - startedAt) / 1000;

      const base = Math.floor(pos.x);
      const span = Math.ceil((W / 2 + L.w) / stride) + 1;
      // конечная лента: индексы в пределах 0..count-1, без зацикливания
      for (
        let i = Math.max(0, base - span);
        i <= Math.min(count - 1, base + span);
        i++
      ) {
        const item = i;
        const cx = (i - pos.x) * stride;
        if (Math.abs(cx) > W / 2 + L.w) continue;

        // волна появления слева направо
        const reveal =
          1 - Math.pow(1 - clamp((age - 0.15 - ((cx + W / 2) / W) * 0.45) / 1.1), 3);
        if (reveal <= 0) continue;

        gl.uniform1f(loc.reveal, reveal);
        // у карточек-постеров параллакса нет — текстура и так на всю рамку
        gl.uniform1f(
          loc.par,
          termCards || reduced ? 0 : clamp(cx / (W * 0.5), -1.4, 1.4) * parP
        );
        gl.uniform1f(
          loc.aspect,
          photos[item].naturalWidth
            ? photos[item].naturalWidth / photos[item].naturalHeight
            : ratio
        );
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, photoTexs[item]);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textTexs[item]);
        gl.uniform2f(loc.center, cx, midY);
        hits.push({ x: cx, i: item });
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

        // панель под курсором?
        const imgTop = midY - L.h / 2 + L.top;
        if (
          pointer.inside &&
          !drag.down &&
          Math.abs(pointer.tx - cx) < L.w / 2 &&
          pointer.ty > imgTop &&
          pointer.ty < imgTop + L.img
        ) {
          hover = item;
        }
      }

      // курсор-кнопка плавно догоняет указатель
      if (cursorEl) {
        const ease = 1 - Math.exp(-dt * 10);
        pointer.x += (pointer.tx - pointer.x) * ease;
        pointer.y += (pointer.ty - pointer.y) * ease;
        const on = hover >= 0 && !reduced ? 1 : 0;
        if (
          Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.3 ||
          Math.abs(on - pointer.on) > 0.001
        ) {
          cursorMoved = true;
        }
        pointer.on += (on - pointer.on) * (1 - Math.exp(-dt * 9));
        cursorEl.style.transform = `translate3d(${(W / 2 + pointer.x).toFixed(1)}px, ${(
          H / 2 + pointer.y
        ).toFixed(1)}px, 0) translate(-50%, -50%) scale(${pointer.on.toFixed(3)})`;
      }
      canvas.style.cursor = hover >= 0 && items[hover].href ? "pointer" : "";

      // спим, когда всё успокоилось и мы вне экрана
      const active =
        (Number.isFinite(age) && age < 2) ||
        Math.abs(target - pos.x) > 1e-4 ||
        Math.abs(pos.v) > 0.001 ||
        bend.x > 0.001 ||
        Math.abs(bend.v) > 0.001 ||
        drag.down ||
        Math.abs(drag.vel) > 0.001 ||
        cursorMoved;
      if (visible && active) raf = requestAnimationFrame(frame);
      else running = false;
    };

    let running = false;
    const wake = () => {
      if (running || !visible) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        wake();
      },
      { rootMargin: "100px" }
    );
    io.observe(host);
    layout();

    // фото загрузились — перезаливаем текстуры
    const loadHandlers = termCards
      ? []
      : photos.map((img, i) => {
          const fn = () => {
            upload(i);
            wake();
          };
          img.addEventListener("load", fn);
          return fn;
        });

    // старт «волны» появления — после шрифтов и картинок
    Promise.all([
      document.fonts.ready,
      document.fonts.load('600 80px "Space Grotesk"').catch(() => {}),
      ...photos.map((p) => (p.decode ? p.decode().catch(() => {}) : Promise.resolve())),
    ]).then(() => {
      if (dead) return;
      paintAll();
      items.forEach((_, i) => upload(i));
      startedAt = performance.now();
      wake();
    });
    startedAt = Infinity;

    let rsTimer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(rsTimer);
      rsTimer = window.setTimeout(() => {
        layout();
        wake();
      }, 80);
    });
    ro.observe(host);
    wake();

    // --- ввод ---
    // Полоса карточек: листаем только когда курсор над ней, остальное — скролл страницы
    const inStrip = (clientY) => {
      const r = host.getBoundingClientRect();
      const stripY = r.top + r.height / 2 + stripOffset; // центр полосы
      return Math.abs(clientY - stripY) < L.h / 2 + 10;
    };
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      const r = host.getBoundingClientRect();
      pointer.tx = e.clientX - r.left - r.width / 2;
      pointer.ty = e.clientY - r.top - r.height / 2;
      if (!pointer.inside) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.inside = true;
      wake();
    };
    const onLeave = () => {
      pointer.inside = false;
      wake();
    };
    const onDown = (e) => {
      if (reduced || e.button !== 0 || !inStrip(e.clientY)) return;
      drag.down = true;
      drag.id = e.pointerId;
      drag.x = e.clientX;
      drag.t = performance.now();
      drag.v = 0;
      drag.vel = 0;
      drag.moved = 0;
      wake();
    };
    const onDrag = (e) => {
      if (!drag.down || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dx = e.clientX - drag.x;
      drag.moved += Math.abs(dx);
      if (drag.moved > 6 && !host.hasPointerCapture(e.pointerId)) {
        host.setPointerCapture(e.pointerId);
      }
      const stride = Math.max(1, L.w + gap);
      drag.off -= dx / stride;
      // резиновые края: чуть дальше края экрана не утащишь
      drag.off = Math.max(
        stripEdge - 0.15,
        Math.min(count - 1 - stripEdge + 0.15, drag.off)
      );
      const v = -dx / stride / Math.max(0.008, (now - drag.t) / 1000);
      drag.v += (v - drag.v) * 0.35;
      drag.x = e.clientX;
      drag.t = now;
    };
    const onUp = (e) => {
      if (!drag.down || e.pointerId !== drag.id) return;
      drag.down = false;
      drag.vel = clamp(drag.v, -6, 6);
      wake();
    };
    const onClick = (e) => {
      if (drag.moved > 6) return;
      let i = hover;
      if (i < 0) {
        const r = host.getBoundingClientRect();
        const px = e.clientX - r.left - r.width / 2;
        const py = e.clientY - r.top - r.height / 2;
        const imgTop = H * 0.075 - L.h / 2 + L.top;
        const hit = hits.find(
          (h) => Math.abs(px - h.x) < L.w / 2 && py > imgTop && py < imgTop + L.img
        );
        if (hit) i = hit.i;
      }
      const href = i >= 0 ? items[i].href : undefined;
      if (href) window.location.assign(href);
    };
    const onWheel = (e) => {
      if (reduced || !inStrip(e.clientY)) return;
      const mult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
      const delta =
        (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * mult;
      // лента конечная: на краях отдаём скролл странице
      if (
        (drag.off <= stripEdge + 0.01 && delta < 0) ||
        (drag.off >= count - 1 - stripEdge - 0.01 && delta > 0)
      ) {
        return;
      }
      e.preventDefault();
      drag.vel = 0;
      drag.off += (delta / Math.max(1, L.w + gap)) * 0.9;
      wake();
    };

    host.addEventListener("wheel", onWheel, { passive: false });
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointermove", onDrag);
    host.addEventListener("pointerup", onUp);
    host.addEventListener("pointercancel", onUp);
    canvas.addEventListener("click", onClick);

    return () => {
      dead = true;
      photos.forEach((img, i) =>
        img.removeEventListener ? img.removeEventListener("load", loadHandlers[i]) : null
      );
      cancelAnimationFrame(raf);
      io.disconnect();
      clearTimeout(rsTimer);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("wheel", onWheel);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onDrag);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("click", onClick);
      textTexs.forEach((t) => gl.deleteTexture(t));
      photoTexs.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(vertBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [items, accent, ink, titleWeight, captionWeight, ratio, termCards]);

  return (
    <section className={`relative ${className}`}>
      <div
        ref={hostRef}
        className="relative h-svh touch-pan-y overflow-hidden select-none"
      >
        {children}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
        {cursor && (
          <div
            data-cursor
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10 will-change-transform"
            style={{ transform: "scale(0)" }}
          >
            {cursor}
          </div>
        )}
        {/* Доступная версия для скринридеров */}
        <ul className="sr-only">
          {items.map((item, i) => (
            <li key={i}>
              {item.href ? (
                <a href={item.href}>
                  {item.title}. {item.caption ?? ""}
                </a>
              ) : (
                `${item.title}. ${item.caption ?? ""}`
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
