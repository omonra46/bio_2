import { useEffect, useRef } from "react";

/*
 * Step Stack — скролл-сцена со стопкой карточек (порт компонента
 * от ReactHive, MIT). Карточки прилетают с физикой пружины и складываются
 * в 3D, верхняя «заливается» инверсией по мере прокрутки.
 * Адаптация под монохром: белая карточка заливается чёрной инверсией.
 */

const SEGMENTS = 16;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => t * t * (3 - 2 * t);

// Один «лицевой» слой карточки: база + инверсная копия по маске + тень + затемнение
function Face({ step }) {
  const mask =
    "radial-gradient(circle at 50% 0%, #000 calc(var(--fill) * 130% - 22%), transparent calc(var(--fill) * 130% - 4%))";
  return (
    <>
      <div className="absolute inset-0">{step.content}</div>
      <div
        className="absolute inset-0"
        style={{
          "--step-bg": "var(--tint)",
          "--step-ink": "var(--tint-ink)",
          "--step-mute": "color-mix(in srgb, var(--tint-ink) 72%, transparent)",
          "--step-accent": "var(--tint-ink)",
          "--step-track": "color-mix(in srgb, var(--tint-ink) 28%, transparent)",
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      >
        {step.content}
      </div>
      <span
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(0deg, transparent 35%, #000)", opacity: "var(--sh)" }}
      />
      <span className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: "var(--dim)" }} />
    </>
  );
}

// Карточка нарезана на сегменты — так она «заворачивается» при подлёте
function Strip({ step, k }) {
  const top = 1 - (k + 1) / SEGMENTS;
  const bottom = k / SEGMENTS;
  const pct = (v) => `calc(${(v * 100).toFixed(3)}% - 1px)`;
  return (
    <div
      className="absolute left-0 w-full [transform-style:preserve-3d]"
      style={{
        bottom: k === 0 ? 0 : "100%",
        height: k === 0 ? `${100 / SEGMENTS}%` : "100%",
        transformOrigin: "50% 100%",
        transform: k === 0 ? undefined : "rotateX(calc(var(--c) * 1deg))",
      }}
    >
      <div
        className="absolute left-0 w-full overflow-hidden"
        style={{
          top: `${-(SEGMENTS - 1 - k) * 100}%`,
          height: `${SEGMENTS * 100}%`,
          borderRadius: "var(--radius)",
          clipPath: `inset(${pct(top)} 0 ${pct(bottom)} 0)`,
        }}
      >
        <Face step={step} />
      </div>
      {k + 1 < SEGMENTS ? <Strip step={step} k={k + 1} /> : null}
    </div>
  );
}

export default function StepStack({
  steps,
  marquee,
  length = 5,
  aspect = 1.12,
  radius = 24,
  tint,
  tintInk,
  curl = 110,
  bounce = 0.5,
  children,
  marqueeClassName = "",
  className = "",
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const paramsRef = useRef({ aspect, curl, bounce });
  useEffect(() => {
    paramsRef.current = { aspect, curl, bounce };
  });

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const cards = [...stage.querySelectorAll("[data-step]")];
    const band = stage.querySelector("[data-band]");
    const unit = stage.querySelector("[data-unit]");
    const deck = stage.querySelector("[data-deck]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = cards.length;
    const springs = cards.map(() => ({ x: reduced ? 1 : 0, v: 0 }));
    const tilt = { x: 0, v: 0 };
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    let progress = -1;
    let prevProgress = 0;
    let w = 0;
    let h = 0;
    let size = { h: 0 };
    let unitW = 1;
    let running = false;
    let inView = true;

    const layout = () => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      const { aspect: a } = paramsRef.current;
      const cw = w < 640 ? Math.min(w * 0.7, 320) : Math.min(w * 0.24, 340, (h * 0.52) / a);
      size = { w: cw, h: cw * a };
      cards.forEach((el) => {
        el.style.width = `${cw}px`;
        el.style.height = `${size.h}px`;
        el.style.margin = `${-size.h / 2}px 0 0 ${-cw / 2}px`;
      });
      unitW = unit?.offsetWidth || 1;
      if (deck) deck.style.perspective = `${Math.max(800, w * 0.9)}px`;
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const { curl: curlDeg, bounce: b } = paramsRef.current;
      const rect = section.getBoundingClientRect();
      const target = reduced ? 0.86 : clamp(-rect.top / Math.max(1, rect.height - h));
      progress = progress < 0 ? target : progress + (target - progress) * (1 - Math.exp(-dt * 6));
      stage.style.setProperty("--p", progress.toFixed(4));
      const vel = (progress - prevProgress) / Math.max(dt, 0.001);
      prevProgress = progress;

      const START = 0.07;
      const END = 0.9;
      const per = n > 1 ? (END - START) / n : END - START;
      const windowW = Math.min(0.1, per * 0.7);
      const STIFF = 110;
      const damp = 2 * Math.sqrt(STIFF) * (1 - b * 0.55);
      const substeps = Math.ceil(dt / 0.008);

      cards.forEach((_, i) => {
        const t = reduced ? 1 : clamp((progress - START - i * per) / windowW);
        const s = springs[i];
        for (let k = 0; k < substeps; k++) {
          const hh = dt / substeps;
          s.v += (STIFF * (t - s.x) - damp * s.v) * hh;
          s.x += s.v * hh;
        }
      });

      // лёгкий наклон стопки от скорости прокрутки
      const tiltTarget = reduced ? 0 : clamp(vel * 26, -1, 1);
      for (let k = 0; k < substeps; k++) {
        const hh = dt / substeps;
        tilt.v += (40 * (tiltTarget - tilt.x) - 2 * Math.sqrt(40) * 0.7 * tilt.v) * hh;
        tilt.x += tilt.v * hh;
      }

      cards.forEach((el, i) => {
        const raw = clamp(springs[i].x, -0.1, 1.15);
        const k = clamp(raw);
        if (raw <= 0.001 && !reduced) {
          el.style.visibility = "hidden";
          return;
        }
        el.style.visibility = "visible";
        let covered = 0;
        for (let j = i + 1; j < n; j++) covered += clamp(springs[j].x);
        const live = k * (1 - Math.min(1, covered));
        const bob = Math.sin(clock * 0.8 + i * 1.7);
        const y = (1 - k) * (h / 2 + size.h * 0.95) - covered * size.h * 0.075 + bob * 3 * live;
        const z = Math.sin(Math.PI * k) * 60;
        const rx = 12 * (1 - k) + tilt.x * 8 * k;
        const rz =
          (i % 2 ? 1 : -1) * 7 * Math.pow(1 - k, 1.5) +
          Math.sin(clock * 0.6 + i * 1.3) * 0.8 * live;
        const sc = 1 - covered * 0.05;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;

        const curlNow = reduced ? 0 : curlDeg * Math.pow(1 - k, 1.4);
        el.style.setProperty("--c", (curlNow / (SEGMENTS - 1)).toFixed(3));
        const flat = curlNow < 0.3;
        el.children[0].style.visibility = flat ? "hidden" : "";
        el.children[1].style.visibility = flat ? "" : "hidden";
        el.style.setProperty("--sh", Math.min(0.55, curlNow / 160).toFixed(3));
        el.style.setProperty("--dim", Math.min(0.45, covered * 0.12).toFixed(3));
        el.style.setProperty(
          "--fill",
          (reduced ? 0 : 1 - smooth(clamp((raw - 0.45) / 0.5))).toFixed(3)
        );
      });

      // бегущая строка за карточками
      if (band) {
        const x = -(((progress * w * 2.4 + clock * 24) % unitW) + unitW);
        band.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      }

      if (inView && !reduced) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const wake = () => {
      if (running || !inView) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        wake();
      },
      { rootMargin: "100px" }
    );
    io.observe(section);
    layout();
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(stage);
    document.fonts.ready.then(() => {
      layout();
      wake();
    });
    wake();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [steps.length]);

  return (
    <section
      ref={sectionRef}
      className={`relative ${className}`}
      style={{ height: `calc(${length} * 100svh)` }}
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-svh overflow-hidden"
        style={{ "--tint": tint, "--tint-ink": tintInk, "--radius": `${radius}px`, "--p": 0 }}
      >
        {children}

        {/* бегущая строка */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden"
        >
          <div
            data-band
            className={`flex w-max whitespace-nowrap will-change-transform ${marqueeClassName}`}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} data-unit={i === 0 ? "" : undefined} className="flex items-center">
                {marquee}
                <span className="mx-[0.35em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-[var(--tint-ink)]" />
              </span>
            ))}
          </div>
        </div>

        {/* стопка карточек */}
        <div
          data-deck
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-0 w-0"
          style={{ perspectiveOrigin: "0 0" }}
        >
          {steps.map((step, i) => (
            <div
              key={i}
              data-step
              className="absolute top-0 left-0 will-change-transform [transform-style:preserve-3d]"
              style={{ visibility: "hidden", transformOrigin: "50% 0%" }}
            >
              <div className="absolute inset-0 [transform-style:preserve-3d]">
                <Strip step={step} k={0} />
              </div>
              <div
                className="absolute inset-0 overflow-hidden shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]"
                style={{ borderRadius: "var(--radius)", visibility: "hidden" }}
              >
                <Face step={step} />
              </div>
            </div>
          ))}
        </div>

        <ol className="sr-only">
          {steps.map((step, i) => (
            <li key={i}>{step.label}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
