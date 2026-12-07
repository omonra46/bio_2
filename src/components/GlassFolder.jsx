import { useCallback, useEffect, useId, useRef, useState } from "react";
import "./glass-folder.css";

/*
 * Glass Folder — стеклянная папка (по мотивам Glassmorphism Folder Cards
 * от Kedhareswer Naidu, MIT). Собирается при появлении, наклоняется к курсору,
 * открывается кликом и раскладывает файлы веером. Только React, ноль зависимостей.
 */

/* ============================ процедурные «арты» ============================ */
/* Палитры перекрашены в монохром под тему сайта (чёрный/белый). */

const RECIPES = {
  aurora: {
    style: "streak",
    colors: ["#f5f5f5", "#e6e6e6", "#c4c4c4", "#8f8f8f", "#4a4a4a", "#232323", "#0c0c0c"],
    scale: 0.7, warp: 1.4, angle: -0.62, gloss: 0.18, veins: 0,
  },
  glacier: {
    style: "streak",
    colors: ["#fafafa", "#d9d9d9", "#9f9f9f", "#e8e8e8", "#bcbcbc", "#ffffff"],
    scale: 0.7, warp: 1.6, angle: 0.35, gloss: 0.25, veins: 0,
  },
  dusk: {
    style: "marble",
    colors: ["#050505", "#262626", "#6e6e6e", "#1c1c1c", "#b5b5b5", "#e6e6e6", "#ffffff"],
    scale: 0.75, warp: 3.6, angle: 0.8, gloss: 0.5, veins: 0.5,
  },
  ember: {
    style: "marble",
    colors: ["#0a0a0a", "#1e1e1e", "#3d3d3d", "#141414", "#9a9a9a", "#e0e0e0", "#ffffff"],
    scale: 0.62, warp: 3.2, angle: -0.5, gloss: 0.55, veins: 0.6,
  },
  verdant: {
    style: "marble",
    colors: ["#070707", "#1c1c1c", "#4a4a4a", "#111111", "#a8a8a8", "#e0e0e0", "#f7f7f7"],
    scale: 0.7, warp: 3.4, angle: 2.1, gloss: 0.5, veins: 0.5,
  },
};

const hexToRgb = (hex) => {
  let s = hex.trim().replace(/^#/, "");
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  const n = /^[0-9a-f]{6}$/i.test(s) ? parseInt(s, 16) : 0x808080;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// mulberry32 — быстрый детерминированный ГПСЧ
const mulberry32 = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x1831565813) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// FNV-1a хеш строки — стабильный seed из имени файла
const hashString = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

// value-noise fBm — основа текстур
const makeFbm = (seed) => {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const grads = new Float32Array(512);
  const p = [];
  for (let i = 0; i < 256; i++) p.push(i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = p[i]; p[i] = p[j]; p[j] = t;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) {
    const a = rand() * Math.PI * 2;
    grads[i * 2] = Math.cos(a);
    grads[i * 2 + 1] = Math.sin(a);
  }

  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const aa = perm[X + perm[Y]] * 2;
    const ba = perm[X + 1 + perm[Y]] * 2;
    const ab = perm[X + perm[Y + 1]] * 2;
    const bb = perm[X + 1 + perm[Y + 1]] * 2;
    const d1 = grads[aa] * xf + grads[aa + 1] * yf;
    const d2 = grads[ba] * (xf - 1) + grads[ba + 1] * yf;
    const d3 = grads[ab] * xf + grads[ab + 1] * (yf - 1);
    const d4 = grads[bb] * (xf - 1) + grads[bb + 1] * (yf - 1);
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    return d1 + u * (d2 - d1) + v * (d3 - d1 + u * (d4 - d3 - d2 + d1));
  };

  return (x, y, octaves) => {
    let sum = 0, amp = 0.5;
    for (let o = 0; o < octaves; o++) {
      sum += amp * noise(x, y);
      const nx = 1.6 * x + 1.2 * y + 7.1;
      y = -1.2 * x + 1.6 * y + 3.3;
      x = nx;
      amp *= 0.5;
    }
    return sum;
  };
};

/* Генерация «арта»: считаем поле шума строками (не блокируя поток),
   апсемплим катмуллом, раскрашиваем по стопам с бликом и прожилками. */
const createArtJob = (width, height, recipe, seed) => {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const colors = recipe.colors.length >= 2 ? recipe.colors : ["#111111", "#eeeeee"];
  const stops = colors.map((c, i) => ({ t: i / (colors.length - 1), c: hexToRgb(c) }));
  const scale = recipe.scale ?? 0.7;
  const warp = recipe.warp ?? 3;
  const gloss = recipe.gloss ?? 0.4;
  const veins = recipe.veins ?? 0;
  const streak = recipe.style === "streak";
  const fbm = makeFbm(seed * 977 + 13);
  const rand = mulberry32(seed + 1);
  const offX = rand() * 50;
  const offY = rand() * 50;
  const angle = (recipe.angle ?? 0) + (rand() - 0.5) * 0.5;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const minDim = Math.min(w, h);
  const halfW = Math.ceil(w / 2) + 3;
  const halfH = Math.ceil(h / 2) + 3;
  const field = new Float32Array(halfW * halfH);
  const detail = new Float32Array(halfW * halfH);
  const nW = new Float32Array(w * h);
  const nH = new Float32Array(w * h);
  const pixels = new Uint8ClampedArray(w * h * 4);
  let row = 0;

  const computeRow = (y) => {
    for (let x = 0; x < halfW; x++) {
      const nx = ((x - 1) * 2 - w / 2) / minDim;
      const ny = ((y - 1) * 2 - h / 2) / minDim;
      let ux = (nx * cosA - ny * sinA) * scale;
      let uy = (nx * sinA + ny * cosA) * scale;
      if (streak) { ux *= 0.14; uy *= 2.2; }
      ux += offX; uy += offY;
      const n1 = fbm(ux, uy, 3);
      const n2 = fbm(ux + 5.2, uy + 1.3, 3);
      const n3 = fbm(ux + warp * n1 + 1.7, uy + warp * n2 + 9.2, 3);
      const n4 = fbm(ux + warp * n1 + 8.3, uy + warp * n2 + 2.8, 3);
      field[y * halfW + x] = fbm(ux + warp * n3, uy + warp * n4, 4);
      detail[y * halfW + x] = Math.hypot(n1, n2);
    }
  };

  const catmull = (p0, p1, p2, p3) => (-p0 + 9 * p1 + 9 * p2 - p3) / 16;

  const upsample = () => {
    const tmp = new Float32Array(w * halfH);
    for (let y = 0; y < halfH; y++) {
      const off = y * halfW;
      for (let x = 0; x < w; x++) {
        const c = (x >> 1) + 1;
        tmp[y * w + x] = x & 1
          ? catmull(field[off + c - 1], field[off + c], field[off + c + 1], field[off + c + 2])
          : field[off + c];
      }
    }
    for (let y = 0; y < h; y++) {
      const c = (y >> 1) + 1;
      for (let x = 0; x < w; x++) {
        nW[y * w + x] = y & 1
          ? catmull(tmp[(c - 1) * w + x], tmp[c * w + x], tmp[(c + 1) * w + x], tmp[(c + 2) * w + x])
          : tmp[c * w + x];
        const cx = (x >> 1) + 1;
        const d0 = detail[c * halfW + cx];
        const dx = x & 1 ? (d0 + detail[c * halfW + cx + 1]) / 2 : d0;
        const dy = y & 1
          ? (x & 1 ? (detail[(c + 1) * halfW + cx] + detail[(c + 1) * halfW + cx + 1]) / 2 : detail[(c + 1) * halfW + cx])
          : dx;
        nH[y * w + x] = (dx + dy) / 2;
      }
    }
  };

  const colorize = () => {
    const sample = [];
    const stride = Math.max(1, Math.floor(nW.length / 4096));
    for (let i = 0; i < nW.length; i += stride) sample.push(nW[i]);
    sample.sort((a, b) => a - b);
    const lo = sample[Math.floor(sample.length * 0.02)];
    const inv = 1 / (sample[Math.floor(sample.length * 0.98)] - lo || 1);
    const LX = -0.55, LZ = -0.65, LY = 0.52;
    const bump = inv * minDim * 0.012;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        let t = (nW[idx] - lo) * inv;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        let si = 1;
        while (si < stops.length - 1 && stops[si].t < t) si++;
        const a = stops[si - 1];
        const b = stops[si];
        let f = (t - a.t) / (b.t - a.t || 1);
        f = f < 0 ? 0 : f > 1 ? 1 : f;
        f = f * f * (3 - 2 * f);
        const gx = (nW[x < w - 1 ? idx + 1 : idx] - nW[x > 0 ? idx - 1 : idx]) * bump;
        const gy = (nW[y < h - 1 ? idx + w : idx] - nW[y > 0 ? idx - w : idx]) * bump;
        const nz = (-gx * LX - gy * LZ + LY) / Math.sqrt(gx * gx + gy * gy + 1);
        const spec = Math.pow(nz > 0 ? nz : 0, 24) * gloss * 255;
        const weave = 1 + 0.035 * Math.sin(t * 150 + nH[idx] * 24);
        const vein = veins * Math.max(0, 1 - Math.abs(nH[idx] - 0.42) * 14) * 0.6;
        const shade = (0.82 + 0.28 * nz) * weave * (1 - vein);
        pixels[idx * 4] = (a.c[0] + (b.c[0] - a.c[0]) * f) * shade + spec;
        pixels[idx * 4 + 1] = (a.c[1] + (b.c[1] - a.c[1]) * f) * shade + spec;
        pixels[idx * 4 + 2] = (a.c[2] + (b.c[2] - a.c[2]) * f) * shade + spec;
        pixels[idx * 4 + 3] = 255;
      }
    }
  };

  return {
    width: w,
    height: h,
    pixels,
    step: (n) => {
      if (row >= halfH) return true;
      const end = Math.min(halfH, row + Math.max(1, n));
      while (row < end) computeRow(row++);
      if (row < halfH) return false;
      upsample();
      colorize();
      return true;
    },
  };
};

/* Очередь задач: считаем арты между кадрами, не подвешивая страницу. */
const artQueue = [];
const artCache = new Map();
let pumping = false;

const pump = () => {
  if (pumping) return;
  pumping = true;
  const tick = () => {
    const deadline = performance.now() + 7;
    while (artQueue.length && performance.now() < deadline) {
      const job = artQueue[0];
      if (job.entry.step(4)) {
        artQueue.shift();
        const canvas = document.createElement("canvas");
        canvas.width = job.entry.width;
        canvas.height = job.entry.height;
        const ctx = canvas.getContext("2d");
        ctx.putImageData(new ImageData(job.entry.pixels, canvas.width, canvas.height), 0, 0);
        job.done(canvas);
      }
    }
    if (artQueue.length) requestAnimationFrame(tick);
    else pumping = false;
  };
  requestAnimationFrame(tick);
};

const paint = (recipe, seed, width, height, priority) => {
  const key = JSON.stringify([recipe, seed, width, height]);
  let p = artCache.get(key);
  if (!p) {
    p = new Promise((resolve) => {
      let i = artQueue.length;
      while (i > 1 && artQueue[i - 1].priority > priority) i--;
      artQueue.splice(i, 0, { entry: createArtJob(width, height, recipe, seed), priority, done: resolve });
      pump();
    });
    artCache.set(key, p);
  }
  return p;
};

const recipeOf = (art) => (typeof art === "string" ? RECIPES[art] : art);

const ArtCanvas = ({ art, seed, w, h, density, priority, className }) => {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const recipe = recipeOf(art);
  const recipeKey = JSON.stringify(recipe);
  const pw = Math.round(w * density);
  const ph = Math.round(h * density);

  useEffect(() => {
    let alive = true;
    setReady(false);
    paint(JSON.parse(recipeKey), seed, pw, ph, priority).then((canvas) => {
      const el = ref.current;
      if (!alive || !el) return;
      el.width = canvas.width;
      el.height = canvas.height;
      el.getContext("2d").drawImage(canvas, 0, 0);
      setReady(true);
    });
    return () => { alive = false; };
  }, [recipeKey, seed, pw, ph, priority]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      data-ready={ready || undefined}
      style={{ width: w, height: h, maxWidth: "none" }}
    />
  );
};

/* ================================ компонент ================================ */

const FOLDER_W = 340;
const FOLDER_H = 272;
const STAGE_DROP = 54;
const FRONT_TOP = 74;
const FRONT_H = FOLDER_H - FRONT_TOP; // 198
const SHEET_W = 272;
const SHEET_H = 184;
const MAX_SHEETS = 4;

const BACK_PATH =
  "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z";
const FRONT_PATH =
  `M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 ${FRONT_H - 22}` +
  `A22 22 0 0 1 318 ${FRONT_H}L22 ${FRONT_H}A22 22 0 0 1 0 ${FRONT_H - 22}Z`;

// Позиция листа в веере: -1..1 (или 0 для одиночного)
const fanSlot = (i, n) => (n <= 1 ? 0 : (i / (n - 1)) * 2 - 1);

export default function GlassFolder({
  label = "My Files",
  meta,
  tone = "light",
  art = "aurora",
  seed = 3,
  image,
  files: initialFiles = [],
  action = "add",        // "add" | "more" | "none"
  onAdd,
  onFilesChange,
  menu = [],
  labelPlacement = "bottom-left",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onFileSelect,
  width = FOLDER_W,
  appear = true,
  appearDelay = 0,
  className,
  style,
}) {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef(null);
  const filesRef = useRef(null);
  const hitRef = useRef(null);
  const keyRef = useRef(null);
  const menuRef = useRef(null);

  const [files, setFiles] = useState(initialFiles);
  const fileIds = useRef(initialFiles.map((_, i) => i));
  const nextId = useRef(initialFiles.length);
  const [dropSlot, setDropSlot] = useState(null);
  const [bump, setBump] = useState(0);
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = useCallback(
    (v) => {
      if (openProp === undefined) setOpenState(v);
      onOpenChange?.(v);
    },
    [openProp, onOpenChange]
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [entered, setEntered] = useState(!appear);

  const scale = width / FOLDER_W;
  const density =
    Math.min(1.5, Math.max(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1)) *
    scale;

  // Папка «собирается», когда попадает в экран
  useEffect(() => {
    if (!appear) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setEntered(true);
      return;
    }
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          timer = window.setTimeout(() => setEntered(true), appearDelay);
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [appear, appearDelay]);

  // Наклон стекла к курсору
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const write = () => {
      raf = 0;
      el.style.setProperty("--gf-px", px.toFixed(3));
      el.style.setProperty("--gf-py", py.toFixed(3));
    };
    const move = (e) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(write);
    };
    const leave = () => {
      px = 0;
      py = 0;
      if (!raf) raf = requestAnimationFrame(write);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Закрытые файлы недоступны для фокуса
  useEffect(() => {
    filesRef.current?.toggleAttribute("inert", !open);
  }, [open]);

  // Escape и клик мимо — закрываем
  useEffect(() => {
    if (!open && !menuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (menuOpen) {
          setMenuOpen(false);
          keyRef.current?.focus();
        } else {
          setOpen(false);
          hitRef.current?.focus();
        }
      }
    };
    const onDown = (e) => {
      const t = e.target;
      if (
        menuOpen &&
        !menuRef.current?.contains(t) &&
        !keyRef.current?.contains(t)
      ) {
        setMenuOpen(false);
      } else if (
        open &&
        !menuOpen &&
        !rootRef.current?.contains(t)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, menuOpen, setOpen]);

  useEffect(() => {
    if (menuOpen) menuRef.current?.querySelector("[role=menuitem]")?.focus();
  }, [menuOpen]);

  // «+» — добавить файл (с анимацией падения)
  const addFile = () => {
    const file = onAdd?.(files) ?? {
      name: "Untitled " + (files.length + 1),
      meta: "Just now",
    };
    const next = [...files, file];
    const slot = nextId.current++;
    fileIds.current = [...fileIds.current, slot];
    setFiles(next);
    setDropSlot(slot);
    setBump((b) => b + 1);
    onFilesChange?.(next);
  };

  const menuItems = [
    { label: open ? "Close folder" : "Open folder", onSelect: () => setOpen(!open) },
    ...menu,
  ];

  const onMenuKey = (e) => {
    const items = Array.from(menuRef.current?.querySelectorAll("[role=menuitem]") ?? []);
    const idx = items.indexOf(document.activeElement);
    const go = (i) => {
      e.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") go(idx + 1);
    else if (e.key === "ArrowUp") go(idx - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Tab") setMenuOpen(false);
  };

  const start = Math.max(0, files.length - MAX_SHEETS);
  const visible = files.slice(start);
  const count = files.length;
  const metaText = meta ?? count + (count === 1 ? " item" : " items");

  return (
    <div
      ref={rootRef}
      className={"gf-root" + (className ? " " + className : "")}
      data-tone={tone}
      data-open={open || undefined}
      data-entered={entered || undefined}
      data-place={labelPlacement}
      style={{ width, height: (FOLDER_H + STAGE_DROP) * scale, ...style }}
    >
      <div
        className="gf-stage"
        style={{ transform: `translateY(${STAGE_DROP * scale}px) scale(${scale})` }}
      >
        <div className="gf-tilt">
          <div className="gf-shadow" aria-hidden="true" />

          {/* Задняя стенка с артом */}
          <div
            className="gf-back"
            style={{ clipPath: `path('${BACK_PATH}')` }}
            aria-hidden="true"
          >
            {image ? (
              <img
                className="gf-art"
                src={image}
                alt=""
                width={FOLDER_W + 24}
                height={FOLDER_H + 24}
                draggable={false}
              />
            ) : art !== "none" ? (
              <ArtCanvas
                className="gf-art"
                art={art}
                seed={seed}
                w={FOLDER_W + 24}
                h={FOLDER_H + 24}
                density={density}
                priority={0}
              />
            ) : null}
            <div className="gf-back-sheen" />
          </div>
          <svg
            className="gf-rim gf-back-rim"
            viewBox={`0 0 ${FOLDER_W} ${FOLDER_H}`}
            aria-hidden="true"
          >
            <path d={BACK_PATH} />
          </svg>

          {/* Переднее стекло */}
          <div
            className={"gf-front" + (bump ? " gf-front--bump" : "")}
            style={{ clipPath: `path('${FRONT_PATH}')` }}
          >
            <div className="gf-tint" aria-hidden="true" />
            <div className="gf-spec" aria-hidden="true" />
            <svg
              className="gf-rim gf-front-rim"
              viewBox={`0 0 ${FOLDER_W} ${FRONT_H}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={"gf-rim-" + uid} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                  <stop offset="0.35" stopColor="#fff" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
                </linearGradient>
              </defs>
              <path d={FRONT_PATH} stroke={`url(#gf-rim-${uid})`} />
            </svg>
            <button
              ref={hitRef}
              type="button"
              className="gf-hit"
              aria-expanded={open}
              aria-label={`${open ? "Закрыть" : "Открыть"} ${label}, ${count} ${count === 1 ? "item" : "items"}`}
              onClick={() => {
                setMenuOpen(false);
                setOpen(!open);
              }}
            />
            <div className="gf-label">
              <span className="gf-title">{label}</span>
              <span className="gf-meta" key={metaText}>
                {metaText}
              </span>
            </div>
          </div>

          {/* Файлы — раскрываются веером */}
          <div
            ref={filesRef}
            className="gf-files"
            role="list"
            aria-label={label + " contents"}
          >
            {visible.map((file, i) => {
              const id = fileIds.current[start + i];
              const slot = fanSlot(i, visible.length);
              const jitter = mulberry32(hashString(file.name) + id);
              const hasArt = !!(file.art || file.image);

              const inner = (
                <>
                  {hasArt ? (
                    file.image ? (
                      <img
                        className="gf-sheet-art"
                        src={file.image}
                        alt=""
                        width={SHEET_W}
                        height={SHEET_H}
                        draggable={false}
                      />
                    ) : (
                      <ArtCanvas
                        className="gf-sheet-art"
                        art={file.art}
                        seed={hashString(file.name) % 997}
                        w={SHEET_W}
                        h={SHEET_H}
                        density={Math.min(density, 1.25)}
                        priority={1}
                      />
                    )
                  ) : (
                    <span className="gf-lines" aria-hidden="true">
                      <i style={{ width: "86%" }} />
                      <i style={{ width: "92%" }} />
                      <i style={{ width: "64%" }} />
                      <i style={{ width: "88%" }} />
                      <i style={{ width: "42%" }} />
                    </span>
                  )}
                  <span className="gf-sheet-head">
                    <span className="gf-sheet-name">{file.name}</span>
                    {file.meta ? <span className="gf-sheet-meta">{file.meta}</span> : null}
                  </span>
                </>
              );

              const sheetClass =
                "gf-sheet" +
                (hasArt ? " gf-sheet--art" : "") +
                (id === dropSlot ? " gf-sheet--drop" : "");
              const sheetStyle = {
                "--gf-slot": slot,
                "--gf-depth": visible.length - 1 - i,
                "--gf-jx": ((jitter() - 0.5) * 10).toFixed(2) + "px",
                "--gf-jr": ((jitter() - 0.5) * 3.2).toFixed(2) + "deg",
                zIndex: i + 1,
              };
              const onAnimEnd = id === dropSlot ? () => setDropSlot(null) : undefined;

              return (
                <div role="listitem" className="gf-sheet-slot" key={id}>
                  {file.href ? (
                    <a
                      className={sheetClass}
                      style={sheetStyle}
                      href={file.href}
                      onClick={() => onFileSelect?.(file, start + i)}
                      onAnimationEnd={onAnimEnd}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className={sheetClass}
                      style={sheetStyle}
                      onClick={() => onFileSelect?.(file, start + i)}
                      onAnimationEnd={onAnimEnd}
                    >
                      {inner}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Клавиша «+» или «···» */}
          {action !== "none" ? (
            <button
              ref={keyRef}
              type="button"
              className={"gf-key gf-key--" + action}
              aria-label={
                action === "add" ? "Add a file to " + label : "More options for " + label
              }
              aria-haspopup={action === "more" ? "menu" : undefined}
              aria-expanded={action === "more" ? menuOpen : undefined}
              aria-controls={action === "more" ? "gf-menu-" + uid : undefined}
              onClick={() => (action === "add" ? addFile() : setMenuOpen((m) => !m))}
            >
              {action === "add" ? (
                <svg className="gf-glyph gf-glyph--plus" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4.5v15M4.5 12h15" />
                </svg>
              ) : (
                <svg className="gf-glyph gf-glyph--more" viewBox="0 0 30 12" aria-hidden="true">
                  <rect x="1" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="11" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="21" y="1.5" width="8" height="9" rx="3.4" />
                </svg>
              )}
            </button>
          ) : null}

          {/* Меню «···» */}
          {action === "more" ? (
            <div
              ref={menuRef}
              id={"gf-menu-" + uid}
              role="menu"
              aria-label={label + " options"}
              className="gf-menu"
              data-open={menuOpen || undefined}
              onKeyDown={onMenuKey}
            >
              {menuItems.map((item, i) => (
                <button
                  key={item.label + i}
                  type="button"
                  role="menuitem"
                  tabIndex={menuOpen ? -1 : undefined}
                  disabled={!menuOpen}
                  className={"gf-menu-item" + (item.danger ? " gf-menu-item--danger" : "")}
                  onClick={() => {
                    setMenuOpen(false);
                    keyRef.current?.focus();
                    item.onSelect?.();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
