import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./pendulum-hero.css";

/*
 * Pendulum Wipe Hero — порт компонента от Kedhareswer Naidu (MIT).
 * Шнур с брелоком делит страницу на две половины: вопрос (тёмная) и ответ (светлая).
 * Настоящая физика двойного маятника: запаздывание, перелёты, автопрокачка,
 * брелок можно схватить и бросить. Уважает prefers-reduced-motion.
 */

const LIGHT = "#f5f5f5"; // светлая сторона (в оригинале бежевый #ece7dd)
const DARK = "#000000";  // тёмная сторона (в оригинале #141414)

const PHYS = {
  g: 4.6, l1: 1, l2: 0.08, m1: 1.5, m2: 1,
  c1: 0.2, c2: 3, hand: 70, lagMax: 1.05, stop: 900, dt: 1 / 240,
};

// Ускорения двойного маятника
const swingAcc = (s, pump) => {
  const { g, l1, l2, m1, m2, c1, c2 } = PHYS;
  const diff = s.a1 - s.a2;
  const denom = 2 * m1 + m2 - m2 * Math.cos(2 * diff);
  const acc1 =
    (-g * (2 * m1 + m2) * Math.sin(s.a1) -
      m2 * g * Math.sin(s.a1 - 2 * s.a2) -
      2 * Math.sin(diff) * m2 * (s.w2 * s.w2 * l2 + s.w1 * s.w1 * l1 * Math.cos(diff))) /
    (l1 * denom);
  const acc2 =
    (2 * Math.sin(diff) *
      (s.w1 * s.w1 * l1 * (m1 + m2) +
        g * (m1 + m2) * Math.cos(s.a1) +
        s.w2 * s.w2 * l2 * m2 * Math.cos(diff))) /
    (l2 * denom);
  return [acc1 - c1 * s.w1 + pump, acc2 - c2 * (s.w2 - s.w1)];
};

// Ускорение брелока (второй маятник на конце шнура)
const charmAcc = (s, acc1) => {
  const { g, l1, l2, c2 } = PHYS;
  const x = l1 * (acc1 * Math.cos(s.a1) - s.w1 * s.w1 * Math.sin(s.a1));
  const f = l1 * (acc1 * Math.sin(s.a1) + s.w1 * s.w1 * Math.cos(s.a1));
  return -((g + f) * Math.sin(s.a2) + x * Math.cos(s.a2)) / l2 - c2 * (s.w2 - s.w1);
};

const stepSwing = (s, pump, dragTo) => {
  const dt = PHYS.dt;
  let acc1, acc2;
  if (dragTo === null) {
    [acc1, acc2] = swingAcc(s, pump);
  } else {
    // тащим мышью: пружина к точке + демпфирование
    acc1 = PHYS.hand * (dragTo - s.a1) - 2 * Math.sqrt(PHYS.hand) * s.w1;
    acc2 = charmAcc(s, acc1);
  }
  const diff = s.a2 - s.a1;
  const over = Math.abs(diff) - PHYS.lagMax;
  if (over > 0) acc2 -= Math.sign(diff) * (PHYS.stop * over + 14 * Math.abs(s.w2 - s.w1));
  s.w1 += acc1 * dt;
  s.w2 += acc2 * dt;
  const LIMIT = 1.25;
  if (s.a1 > LIMIT && s.w1 > 0) s.w1 *= 0.9;
  if (s.a1 < -LIMIT && s.w1 < 0) s.w1 *= 0.9;
  s.a1 += s.w1 * dt;
  s.a2 += s.w2 * dt;
};

const amplitudeOf = (s) => {
  const w = PHYS.g / (PHYS.l1 + PHYS.l2);
  const cosA = (s.w1 * s.w1) / (2 * w) + (1 - Math.cos(s.a1));
  return Math.acos(Math.max(-1, 1 - cosA));
};

// Автопрокачка: мягкий момент к целевой амплитуде
const pumpTorque = (s, target) => {
  const diff = target - amplitudeOf(s);
  return (Math.max(-0.7, Math.min(0.9, 9 * diff)) * s.w1) / (Math.abs(s.w1) + 0.25);
};

const angleFrom = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);

// Полигон экрана справа от линии шнура (клип тёмной половины)
function rightOfLine(pivot, angle, w, h) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const f = (p) => (p[0] - pivot[0]) * cos - (p[1] - pivot[1]) * sin;
  const corners = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

const spanOf = (pivot, x0, y0, x1, y1) => {
  const angles = [
    angleFrom(pivot, [x0, y1]),
    angleFrom(pivot, [x1, y1]),
    angleFrom(pivot, [x1, y0]),
    angleFrom(pivot, [x0, y0]),
  ];
  return [Math.min(...angles), Math.max(...angles)];
};

// Шнур полностью слева/справа от текста — переключаем соответствующую сторону
const hiddenSide = (angle, span) => (angle < span[0] ? "L" : angle > span[1] ? "R" : null);

// Появление: шнур «падает» на место
function dropIn(t) {
  const d = Math.max(0, t - 0.15);
  if (d <= 0) return 0.55;
  const g = 1 - Math.exp(-5.2 * d) * Math.cos(7.5 * d);
  return 0.55 + 0.45 * Math.min(1.04, g);
}

const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function PendulumHero({
  height = "100svh",
  brand = "omonra",
  questions,
  answers,
  tagline,
  ctaLabel = "Обсудить проект",
  ctaHref = "#contacts",
  charm = "/charm.webp",
  autoplay = true,
  className,
}) {
  const rootRef = useRef(null);
  const rightFaceRef = useRef(null);
  const shadeRef = useRef(null);
  const ropeMainRef = useRef(null);
  const ropeShadowRef = useRef(null);
  const ropeHighlightRef = useRef(null);
  const charmBoxRef = useRef(null);
  const charmRef = useRef(null);

  const [faces, setFaces] = useState({ L: 0, R: 0 });
  const [fit, setFit] = useState(null);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });

  const store = useRef({
    s: { a1: -0.5, w1: 0, a2: -0.5, w2: 0 },
    faces: { L: 0, R: 0 },
    armed: { L: false, R: false },
    w: 0,
    h: 0,
    fit: null,
    drag: null,
    lastUser: -1e9,
    t0: 0,
    reduced: false,
    autoplay,
    nq: questions.length,
    na: answers.length,
    hover: null,
  });
  store.current.autoplay = autoplay;
  store.current.nq = questions.length;
  store.current.na = answers.length;

  // Геометрия шнура: длина, точка подвеса, размер брелока
  const ropeLayout = useCallback((w, h, reduced) => {
    const fullLen = Math.max(0.72 * h, Math.min(1.9 * h, 1.25 * w));
    const gutter = Math.max(16, Math.min(48, w * 0.034));
    const pivotX = reduced ? gutter * 0.5 : w / 2;
    const pivotY = Math.min(0.66 * h - fullLen, -(w / 2) / Math.tan(0.72));
    const visibleLen = 0.66 * h - pivotY;
    const charmW = Math.max(56, Math.min(104, h * 0.1, w * 0.17));
    return { L: visibleLen, p: [pivotX, pivotY], charm: charmW };
  }, []);

  // Замер текста: подгоняем размер дисплейного шрифта под ширину экрана
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let alive = true;
    const measure = () => {
      const rect = root.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const gutter = Math.max(16, Math.min(48, w * 0.034));
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = "900 100px PwhDisplay, 'Archivo Black', 'Arial Black', sans-serif";
      const availW = w - 2 * gutter - 8;
      const sizeOf = (text) => {
        const lines = text.split("\n");
        let maxW = 0;
        for (const ln of lines) maxW = Math.max(maxW, ctx.measureText(ln).width);
        const size = Math.max(
          28,
          Math.min((availW / maxW) * 100, w * 0.125, (h * 0.3) / (lines.length * 0.9))
        );
        return { s: size, w: (maxW * size) / 100, h: lines.length * 0.92 * size };
      };
      const qs = questions.map(sizeOf);
      const ans = answers.map(sizeOf);
      const all = qs.concat(ans);
      const f = {
        q: qs.map((v) => v.s),
        a: ans.map((v) => v.s),
        w: Math.max(...all.map((v) => v.w)),
        h: Math.max(...all.map((v) => v.h)),
      };
      if (alive) {
        store.current.fit = f;
        store.current.w = w;
        store.current.h = h;
        setFit(f);
        setViewport({ w, h });
      }
    };
    measure();
    const fonts = document.fonts;
    if (fonts) {
      Promise.all([
        fonts.load("900 100px PwhDisplay"),
        fonts.load('400 100px "Archivo Black"'),
        fonts.load("600 16px PwhUi"),
      ])
        .then(measure)
        .catch(() => {});
    }
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [questions, answers]);

  // Основной цикл: физика + отрисовка
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const O = store.current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    O.reduced = mq.matches;
    const onMq = () => {
      O.reduced = mq.matches;
    };
    mq.addEventListener("change", onMq);

    let raf = 0;
    let last = performance.now();
    O.t0 = last;
    let acc = 0;
    let inView = true;
    const io = new IntersectionObserver((entries) => {
      inView = entries[0] ? entries[0].isIntersecting : true;
    });
    io.observe(root);
    if (O.reduced) {
      O.s.a1 = 0;
      O.s.a2 = 0;
    }

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = O.w;
      const h = O.h;
      const fit = O.fit;
      if (!w || !h || !fit || !inView) return;

      const { L, p: pivot, charm: charmW } = ropeLayout(w, h, O.reduced);
      const s = O.s;
      const elapsed = (now - O.t0) / 1000;

      const cx = w / 2;
      const cy = h * 0.42;
      const span = spanOf(pivot, cx - fit.w / 2, cy - fit.h / 2, cx + fit.w / 2, cy + fit.h / 2);
      const targetAmp = Math.max(-span[0], span[1]) + 0.06;
      const idle = now - O.lastUser > 3200 && !O.drag;

      let pump = 0;
      if (!O.reduced && !O.drag && O.autoplay && idle && elapsed > 1.6) {
        pump = pumpTorque(s, Math.min(1.05, targetAmp + 0.03));
      }

      acc += dt;
      let steps = 0;
      while (acc >= PHYS.dt && steps < 40) {
        stepSwing(s, pump, O.drag ? O.drag.to : null);
        acc -= PHYS.dt;
        steps++;
      }
      if (steps >= 40) acc = 0;

      const angle = s.a1;
      const side = hiddenSide(angle, span);
      let changed = false;
      if (side === "L") {
        if (O.armed.L) {
          O.faces = { L: (O.faces.L + 1) % O.na, R: O.faces.R };
          O.armed.L = false;
          changed = true;
        }
        O.armed.L = true;
      }
      if (side === "R") {
        if (O.armed.R) {
          O.faces = { L: O.faces.L, R: (O.faces.R + 1) % O.nq };
          O.armed.R = false;
          changed = true;
        }
        O.armed.R = true;
      }
      if (changed) setFaces({ ...O.faces });

      // длина шнура с анимацией появления
      const reveal = O.reduced ? 1 : dropIn(elapsed);
      const len = L * reveal;
      const ex = pivot[0] + len * Math.sin(angle);
      const ey = pivot[1] + len * Math.cos(angle);

      // клип тёмной половины — полигон справа от шнура
      const poly = rightOfLine(pivot, angle, w, h);
      const rf = rightFaceRef.current;
      if (rf) {
        rf.style.clipPath = poly.length
          ? `polygon(${poly.map((p) => `${p[0].toFixed(2)}px ${p[1].toFixed(2)}px`).join(",")})`
          : "polygon(0 0,0 0,0 0)";
      }

      // тень от шнура
      const shade = shadeRef.current;
      if (shade) {
        shade.style.height = `${(L + h * 2).toFixed(0)}px`;
        shade.style.transform = `translate(${pivot[0].toFixed(2)}px,${pivot[1].toFixed(2)}px) rotate(${(-angle).toFixed(5)}rad) translateX(-100%)`;
      }

      // три линии шнура: тень, основа, блик
      const main = ropeMainRef.current;
      const shadow = ropeShadowRef.current;
      const hl = ropeHighlightRef.current;
      if (main && shadow && hl) {
        const ox = -0.7 * Math.cos(angle);
        const oy = 0.7 * Math.sin(angle);
        for (const [el, dx, dy] of [
          [shadow, 7, 11],
          [main, 0, 0],
          [hl, ox, oy],
        ]) {
          el.setAttribute("x1", (pivot[0] + dx).toFixed(2));
          el.setAttribute("y1", (pivot[1] + dy).toFixed(2));
          el.setAttribute("x2", (ex + dx).toFixed(2));
          el.setAttribute("y2", (ey + dy).toFixed(2));
        }
      }

      // брелок на конце шнура
      const box = charmBoxRef.current;
      const charmEl = charmRef.current;
      if (box && charmEl) {
        box.style.transform = `translate(${(ex - charmW / 2).toFixed(2)}px,${(ey - charmW * 0.012).toFixed(2)}px)`;
        charmEl.style.transform = `rotate(${(-s.a2).toFixed(5)}rad)`;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, [ropeLayout]);

  // --- ввод ---
  const local = (e) => {
    const r = rootRef.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const kick = (dir, power) => {
    const O = store.current;
    O.s.w1 += dir * power;
    O.lastUser = performance.now();
  };
  const tugDir = () => {
    const s = store.current.s;
    return s.w1 !== 0 ? Math.sign(s.w1) : -Math.sign(s.a1 || 1);
  };

  const onCharmDown = (e) => {
    const O = store.current;
    if (!O.w) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { p } = ropeLayout(O.w, O.h, O.reduced);
    const pt = local(e);
    const angle = angleFrom(p, pt);
    O.drag = {
      id: e.pointerId,
      to: angle,
      hist: [[performance.now(), angle]],
      moved: 0,
      x0: pt[0],
      y0: pt[1],
    };
    O.lastUser = performance.now();
  };
  const onCharmMove = (e) => {
    const O = store.current;
    const D = O.drag;
    if (!D || D.id !== e.pointerId) return;
    const { p } = ropeLayout(O.w, O.h, O.reduced);
    const pt = local(e);
    const angle = Math.max(-1.2, Math.min(1.2, angleFrom(p, pt)));
    D.to = angle;
    D.moved = Math.max(D.moved, Math.hypot(pt[0] - D.x0, pt[1] - D.y0));
    const now = performance.now();
    D.hist.push([now, angle]);
    while (D.hist.length > 2 && now - D.hist[0][0] > 90) D.hist.shift();
    O.lastUser = now;
  };
  const onCharmUp = (e) => {
    const O = store.current;
    const D = O.drag;
    if (!D || D.id !== e.pointerId) return;
    O.drag = null;
    O.lastUser = performance.now();
    if (D.moved < 6) {
      kick(tugDir(), 0.75);
      return;
    }
    const first = D.hist[0];
    const last = D.hist[D.hist.length - 1];
    const dt = (last[0] - first[0]) / 1000;
    if (dt > 0.008) O.s.w1 = Math.max(-3.2, Math.min(3.2, (last[1] - first[1]) / dt));
  };

  // лёгкий толчок при движении мыши рядом со шнуром
  const onRootMove = (e) => {
    const O = store.current;
    if (O.drag || e.pointerType !== "mouse" || !O.w) return;
    const { L, p } = ropeLayout(O.w, O.h, O.reduced);
    const pt = local(e);
    const prev = O.hover;
    const now = performance.now();
    O.hover = [pt[0], pt[1], now];
    if (!prev || now - prev[2] > 80) return;
    const angle = O.s.a1;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const along = (pt[0] - p[0]) * sin + (pt[1] - p[1]) * cos;
    const across = (pt[0] - p[0]) * cos - (pt[1] - p[1]) * sin;
    if (along < 0 || along > L * 1.08 || Math.abs(across) > 26) return;
    const dx = (pt[0] - prev[0]) * cos - (pt[1] - prev[1]) * sin;
    O.s.w1 += Math.max(-0.12, Math.min(0.12, (dx / L) * 1.6));
    O.lastUser = now;
  };

  const onCharmKey = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      kick(e.key === "ArrowLeft" ? -1 : 1, 0.6);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      kick(tugDir(), 0.75);
    }
  };

  const { charm: V } = ropeLayout(viewport.w || 1440, viewport.h || 900, false);

  const renderFace = (side) => {
    const isLeft = side === "L";
    const bg = isLeft ? LIGHT : DARK;
    const color = isLeft ? DARK : LIGHT;
    const texts = isLeft ? answers : questions;
    const idx = faces[side] % texts.length;
    const fontSize = fit ? (isLeft ? fit.a : fit.q)[idx] : 0;
    const tab = isLeft ? -1 : undefined; // фоновая половина не фокусируется
    return (
      <div
        ref={isLeft ? undefined : rightFaceRef}
        className="pwh-face"
        aria-hidden={isLeft ? true : undefined}
        style={{ background: bg, color, zIndex: isLeft ? 0 : 2 }}
      >
        <div className="pwh-wash" />
        <h1
          className="pwh-head"
          style={{
            fontSize: fontSize ? `${fontSize.toFixed(2)}px` : "11cqw",
            visibility: fit ? "visible" : "hidden",
          }}
        >
          {texts[idx].split("\n").map((line, i) => (
            <span key={i} className="pwh-line pwh-in" style={{ animationDelay: `${(0.55 + i * 0.09).toFixed(2)}s` }}>
              {line}
            </span>
          ))}
        </h1>
        <div className="pwh-foot pwh-fade">
          <p className="pwh-tagline">{tagline}</p>
          <a className="pwh-cta" href={ctaHref} tabIndex={tab} style={{ background: color, color: bg }}>
            {ctaLabel}
            <ArrowIcon />
          </a>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={"pwh-root" + (className ? " " + className : "")}
      onPointerMove={onRootMove}
      style={{
        height,
        width: "100%",
        "--color-background": DARK,
        "--color-foreground": LIGHT,
        background: DARK,
        color: LIGHT,
      }}
    >
      {renderFace("L")}
      <div ref={shadeRef} className="pwh-shade" style={{ zIndex: 1 }} />
      {renderFace("R")}

      <svg className="pwh-rope" aria-hidden="true">
        <line ref={ropeShadowRef} stroke="rgba(0,0,0,.14)" strokeWidth={3} strokeLinecap="round" />
        <line ref={ropeMainRef} stroke="#7d7870" strokeWidth={2} strokeLinecap="round" />
        <line ref={ropeHighlightRef} stroke="rgba(255,255,255,.3)" strokeWidth={0.8} strokeLinecap="round" />
      </svg>

      <div ref={charmBoxRef} className="pwh-charmbox" style={{ width: V, height: V * 1.2167 }}>
        <button
          ref={charmRef}
          type="button"
          className="pwh-charm"
          aria-label="Потяните бирку, чтобы перевернуть страницу"
          onPointerDown={onCharmDown}
          onPointerMove={onCharmMove}
          onPointerUp={onCharmUp}
          onPointerCancel={onCharmUp}
          onKeyDown={onCharmKey}
          style={{ width: V, height: V * 1.2167 }}
        >
          <img src={charm} alt="" width={Math.round(V)} height={Math.round(V * 1.2167)} draggable={false} />
        </button>
      </div>

      <p
        style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", margin: 0 }}
        aria-live="polite"
      >
        {questions[faces.R % questions.length].split("\n").join(" ") +
          " " +
          answers[faces.L % answers.length].split("\n").join(" ")}
      </p>
    </div>
  );
}
