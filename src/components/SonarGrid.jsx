import { useEffect, useRef } from "react";

/*
 * Sonar Grid — интерактивный фон из точечной сетки (по мотивам Sonar Grid от NIMA MZ, MIT).
 * Кольца сонара расходятся от клика, случайные «пинги» поддерживают анимацию живой,
 * одно кольцо уже летит при первой отрисовке. Canvas, ноль зависимостей.
 */

const MAX_DPR = 2;
const TAU = Math.PI * 2;

// Плавный горб профиля кольца (smoothstep)
const smoothstep = (t) => t * t * (3 - 2 * t);

export default function SonarGrid({
  spacing = 26,      // расстояние между точками
  dotRadius = 1.4,    // радиус базовой точки
  baseOpacity = 0.28, // прозрачность базовой сетки
  color,              // цвет точек; если не задан — берётся из CSS-цвета канваса
  pingEvery = 2.4,    // случайный «пинг» каждые N секунд (0 = выключить)
  speed = 260,        // скорость расхождения кольца, px/сек
  ringWidth = 90,     // толщина кольца
  amplitude = 2.2,    // во сколько раз увеличивается точка в кольце
  interactive = true, // кольца по клику
  maxRings = 6,       // максимум одновременных колец
  seedPing = true,    // кольцо «в полёте» при первой отрисовке
  pingArea = [0.15, 0.2, 0.85, 0.8], // зона случайных пингов [x0, y0, x1, y1]
  className = "",
  children,
  ...rest
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const ringsRef = useRef([]);
  const settingsRef = useRef({});
  const refreshRef = useRef(() => {});

  // Держим свежие настройки доступными внутри анимации без её перезапуска
  settingsRef.current = {
    spacing,
    dotRadius,
    baseOpacity,
    pingEvery,
    speed,
    ringWidth,
    amplitude,
    interactive,
    maxRings,
    seedPing,
    pingArea,
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let rafId = 0;
    let idleTimer = 0;
    let inView = true;
    let sized = false;
    let dotColor = "";
    let nextPing = performance.now() + settingsRef.current.pingEvery * 1000;

    const readColor = () => {
      dotColor = getComputedStyle(canvas).color;
    };

    const addRing = (x, y, t) => {
      readColor();
      const rings = ringsRef.current;
      rings.push({ x, y, born: t });
      while (rings.length > settingsRef.current.maxRings) rings.shift();
    };

    const draw = (t) => {
      const s = settingsRef.current;
      const lifetime = (Math.hypot(width, height) + s.ringWidth) / s.speed;

      // Убираем умершие кольца
      ringsRef.current = ringsRef.current.filter(
        (r) => (t - r.born) / 1000 < lifetime
      );

      const live = ringsRef.current.map((r) => {
        const age = (t - r.born) / 1000;
        const radius = age * s.speed;
        return {
          x: r.x,
          y: r.y,
          radius,
          reach: radius + s.ringWidth,
          fade: 1 - age / lifetime,
        };
      });

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = dotColor;

      // Сетка точек, центрированная в контейнере
      const cols = Math.ceil(width / s.spacing) + 1;
      const rows = Math.ceil(height / s.spacing) + 1;
      const offsetX = (width - (cols - 1) * s.spacing) / 2;
      const offsetY = (height - (rows - 1) * s.spacing) / 2;

      const boosted = [];

      // Базовые точки — одной заливкой
      ctx.globalAlpha = s.baseOpacity;
      ctx.beginPath();
      for (let col = 0; col < cols; col++) {
        const x = offsetX + col * s.spacing;
        for (let row = 0; row < rows; row++) {
          const y = offsetY + row * s.spacing;
          let strength = 0;
          for (const ring of live) {
            if (Math.abs(x - ring.x) > ring.reach || Math.abs(y - ring.y) > ring.reach)
              continue;
            const dist = Math.abs(Math.hypot(x - ring.x, y - ring.y) - ring.radius);
            if (dist >= s.ringWidth) continue;
            const profile = 1 - dist / s.ringWidth;
            const value = smoothstep(profile) * ring.fade;
            if (value > strength) strength = value;
          }
          if (strength < 0.01) {
            ctx.moveTo(x + s.dotRadius, y);
            ctx.arc(x, y, s.dotRadius, 0, TAU);
          } else {
            boosted.push(x, y, strength);
          }
        }
      }
      ctx.fill();

      // Точки внутри кольца — ярче и крупнее
      for (let i = 0; i < boosted.length; i += 3) {
        const x = boosted[i];
        const y = boosted[i + 1];
        const strength = boosted[i + 2] ?? 0;
        ctx.globalAlpha = s.baseOpacity + (1 - s.baseOpacity) * strength;
        ctx.beginPath();
        ctx.arc(x, y, s.dotRadius * (1 + s.amplitude * strength), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Первая отрисовка: одно кольцо уже «в полёте»
      if (!sized) {
        sized = true;
        const [ax0, ay0, ax1, ay1] = settingsRef.current.pingArea;
        if (settingsRef.current.seedPing && !reduceMotion.matches) {
          addRing(
            width * (ax0 + (ax1 - ax0) * 0.68),
            height * (ay0 + (ay1 - ay0) * 0.34),
            performance.now() - 500
          );
        }
      }
      draw(performance.now());
    };

    const tick = (t) => {
      rafId = 0;
      if (!inView || document.hidden) return;

      // Reduced motion: никакой анимации, просто статичная сетка
      if (reduceMotion.matches) {
        ringsRef.current = [];
        draw(t);
        return;
      }

      const s = settingsRef.current;

      // Случайный «пинг» — сетка живёт сама по себе
      if (s.pingEvery > 0 && t >= nextPing) {
        const [ax0, ay0, ax1, ay1] = s.pingArea;
        addRing(
          width * (ax0 + Math.random() * (ax1 - ax0)),
          height * (ay0 + Math.random() * (ay1 - ay0)),
          t
        );
        nextPing = t + s.pingEvery * 1000;
      }

      draw(t);

      if (ringsRef.current.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else if (s.pingEvery > 0) {
        // Колец нет — спим до следующего пинга
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(
          () => tick(performance.now()),
          Math.max(16, nextPing - t)
        );
      }
    };

    const wake = () => {
      if (!rafId) {
        window.clearTimeout(idleTimer);
        rafId = requestAnimationFrame(tick);
      }
    };

    // Перечитать цвет (смена темы) и разбудить анимацию
    const refresh = () => {
      readColor();
      nextPing = Math.min(
        nextPing,
        performance.now() + settingsRef.current.pingEvery * 1000
      );
      wake();
    };
    refreshRef.current = refresh;

    const onPointerDown = (e) => {
      if (!settingsRef.current.interactive || reduceMotion.matches) return;
      const rect = container.getBoundingClientRect();
      addRing(e.clientX - rect.left, e.clientY - rect.top, performance.now());
      wake();
    };

    const onVisibility = () => {
      if (!document.hidden) wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectObserver = new IntersectionObserver(
      ([entry]) => {
        inView = entry?.isIntersecting ?? true;
        if (inView) wake();
      },
      { threshold: 0 }
    );
    const themeObserver = new MutationObserver(() => refresh());

    readColor();
    resize();
    resizeObserver.observe(container);
    intersectObserver.observe(container);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
    container.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisibility);
    reduceMotion.addEventListener("change", wake);
    wake();

    return () => {
      resizeObserver.disconnect();
      intersectObserver.disconnect();
      themeObserver.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceMotion.removeEventListener("change", wake);
      cancelAnimationFrame(rafId);
      window.clearTimeout(idleTimer);
      refreshRef.current = () => {};
    };
  }, []);

  // При смене пропсов — перечитываем цвет и будим анимацию
  useEffect(() => {
    refreshRef.current();
  });

  return (
    <div
      ref={containerRef}
      data-slot="sonar-grid"
      className={`relative isolate overflow-hidden ${
        interactive ? "cursor-crosshair" : ""
      } ${className}`}
      {...rest}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 size-full text-white"
        style={color ? { color } : undefined}
      />
      {children}
    </div>
  );
}
