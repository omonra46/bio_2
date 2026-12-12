/*
 * Decrypt Text — текст «расшифровывается» из случайных символов, символ за символом.
 * Порт Decrypt Text от Mehi (21st.dev, MIT). Адаптация под монохромную тему
 * проекта: только чёрный, белый и оттенки серого.
 */

import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

const DISPLAY_GLYPHS = "#%&@$?!*+=/{}[]<>~^";
const TERMINAL_GLYPHS = "abcdef0123456789$#%&*+=/|_~";
const HOVER_COOLDOWN = 1500;
const SCRAMBLE_TICK = 35;
const FLASH_DURATION = 420;

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

function useVisibilityPause(ref, { threshold = 0.1 } = {}) {
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setInView(entries.some((entry) => entry.isIntersecting)), {
      threshold,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold]);

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState !== "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return inView && pageVisible;
}

function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 1831565813) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function DecryptText({
  text,
  glyphs,
  speed = 45,
  stagger = 55,
  startDelay = 350,
  jitter = 120,
  trigger = "inview",
  variant = "display",
  loop = 7000,
  retriggerOnHover = true,
  seed = 1,
  as: Component = "p",
  reducedMotion,
  onDecrypted,
  className,
  ...rest
}) {
  const rootRef = useRef(null);
  const charRefs = useRef([]);
  const frameRef = useRef(null);
  const loopRef = useRef(null);
  const lastRunRef = useRef(-Infinity);
  const startedRef = useRef(false);
  const runCountRef = useRef(0);
  const onDecryptedRef = useRef(onDecrypted);
  onDecryptedRef.current = onDecrypted;

  const scope = `decrypt-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const systemReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const reduced = reducedMotion ?? (mounted ? systemReduced : false);
  const visible = useVisibilityPause(rootRef, { threshold: 0.12 });
  const terminal = variant === "terminal";
  const glyphSet = glyphs && glyphs.length > 0 ? glyphs : terminal ? TERMINAL_GLYPHS : DISPLAY_GLYPHS;

  const words = useMemo(() => {
    const result = [];
    let index = 0;
    for (const word of text.split(" ")) {
      const chars = [];
      for (const ch of Array.from(word)) {
        chars.push({ i: index, ch });
        index += 1;
      }
      result.push(chars);
    }
    return result;
  }, [text]);

  const totalChars = useMemo(() => words.reduce((sum, word) => sum + word.length, 0), [words]);

  const cancel = useCallback(() => {
    if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    if (loopRef.current) clearTimeout(loopRef.current);
    loopRef.current = null;
  }, []);

  const reset = useCallback(() => {
    for (const node of charRefs.current) {
      if (!node) continue;
      node.textContent = node.dataset.mkChar ?? node.textContent;
      node.dataset.state = "plain";
    }
  }, []);

  const run = useCallback(() => {
    const rng = makeRng(seed + runCountRef.current * 7919);
    runCountRef.current += 1;
    cancel();

    const nodes = charRefs.current.filter((node) => node != null);
    if (nodes.length === 0) return;

    lastRunRef.current = performance.now();
    startedRef.current = true;

    const delays = new Float64Array(nodes.length);
    const ticks = new Float64Array(nodes.length);
    const locked = new Uint8Array(nodes.length);

    nodes.forEach((node, index) => {
      delays[index] = startDelay + index * stagger + (rng() * 2 - 1) * jitter;
      ticks[index] = 0;
      node.dataset.state = "scramble";
      node.textContent = glyphSet.charAt((rng() * glyphSet.length) | 0);
    });

    let remaining = nodes.length;
    const startedAt = performance.now();

    const frame = () => {
      const elapsed = performance.now() - startedAt;
      for (let index = 0; index < nodes.length; index += 1) {
        if (locked[index]) continue;
        const node = nodes[index];
        if (elapsed >= (delays[index] ?? 0)) {
          node.textContent = node.dataset.mkChar ?? "";
          node.dataset.state = "lock";
          locked[index] = 1;
          remaining -= 1;
        } else if (elapsed >= (ticks[index] ?? 0)) {
          node.textContent = glyphSet.charAt((rng() * glyphSet.length) | 0);
          ticks[index] = elapsed + speed + rng() * SCRAMBLE_TICK;
        }
      }

      if (remaining <= 0) {
        frameRef.current = null;
        onDecryptedRef.current?.();
        if (loop !== false && loop > 0) {
          loopRef.current = setTimeout(() => {
            loopRef.current = null;
            run();
          }, loop);
        }
        return;
      }

      frameRef.current = requestAnimationFrame(frame);
    };

    frameRef.current = requestAnimationFrame(frame);
  }, [cancel, glyphSet, jitter, loop, seed, speed, stagger, startDelay]);

  useLayoutEffect(() => {
    if (reduced) {
      cancel();
      reset();
      return;
    }

    if (!visible) {
      cancel();
      reset();
      startedRef.current = false;
      return;
    }

    if (trigger === "hover") {
      if (!startedRef.current) reset();
      return;
    }

    if (!startedRef.current) {
      run();
      return;
    }

    if (loop !== false && loop > 0 && frameRef.current == null && loopRef.current == null) {
      loopRef.current = setTimeout(() => {
        loopRef.current = null;
        run();
      }, Math.min(loop, 3000));
    }
  }, [cancel, loop, reduced, reset, run, trigger, visible]);

  useEffect(
    () => () => {
      cancel();
      startedRef.current = false;
    },
    [cancel]
  );

  const handlePointerEnter = useCallback(() => {
    if (reduced || !retriggerOnHover) return;
    if (frameRef.current == null && performance.now() - lastRunRef.current >= HOVER_COOLDOWN) run();
  }, [reduced, retriggerOnHover, run]);

  const lockedColor = "var(--decrypt-fg, #f5f5f5)";
  const scrambledColor = terminal
    ? "color-mix(in oklab, var(--decrypt-fg, #f5f5f5) 50%, transparent)"
    : "color-mix(in oklab, var(--decrypt-fg, #f5f5f5) 30%, transparent)";

  const css = `
.${scope} [data-mk-char]{color:${lockedColor};}
.${scope} [data-mk-char][data-state="scramble"]{color:${scrambledColor};}
.${scope} [data-mk-char][data-state="lock"]{color:${lockedColor};animation:${scope}-flash ${FLASH_DURATION}ms cubic-bezier(.2,0,0,1);}
@keyframes ${scope}-flash{0%{color:#ffffff;text-shadow:0 0 20px rgba(255,255,255,.45);}100%{text-shadow:0 0 0 transparent;}}
.${scope} [data-mk-caret]{animation:${scope}-caret 1.1s steps(1) infinite;}
@keyframes ${scope}-caret{50%{opacity:0;}}
@media (prefers-reduced-motion: reduce){.${scope} [data-mk-char][data-state="lock"],.${scope} [data-mk-caret]{animation:none;}}
`;

  let counter = -1;
  const characters = (
    <span aria-hidden="true" className="select-none">
      {words.map((word, wordIndex) => (
        <Fragment key={wordIndex}>
          <span className="inline-block whitespace-pre">
            {word.map(({ i, ch }) => {
              counter += 1;
              const index = counter;
              return (
                <span
                  key={i}
                  data-mk-char={ch}
                  data-state="plain"
                  ref={(node) => {
                    charRefs.current[index] = node;
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
          {wordIndex < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </span>
  );

  const defaultType = terminal
    ? "block font-mono text-[clamp(0.78rem,2.4vw,1rem)] leading-relaxed"
    : "block text-balance text-[clamp(1.6rem,5.2vw,3.3rem)] leading-[1.15] tracking-[-0.03em]";

  return (
    <Component
      ref={rootRef}
      data-motion={reduced ? "static" : "animated"}
      data-variant={variant}
      data-chars={totalChars}
      onPointerEnter={handlePointerEnter}
      className={["w-full", defaultType, className].filter(Boolean).join(" ")}
      {...rest}
    >
      <style>{css}</style>
      <span className="sr-only">{text}</span>
      {terminal ? (
        <span
          className={`${scope} inline-flex max-w-full flex-wrap items-baseline gap-x-1 rounded-[10px] border border-white/15 bg-white/[0.04] px-4 py-3 align-middle`}
        >
          <span aria-hidden="true" className="text-white/60">
            $
          </span>
          {characters}
          <span
            aria-hidden="true"
            data-mk-caret=""
            className="inline-block h-[1.05em] w-[0.55em] align-text-bottom bg-white/70"
          />
        </span>
      ) : (
        <span className={`${scope} block`}>{characters}</span>
      )}
    </Component>
  );
}
