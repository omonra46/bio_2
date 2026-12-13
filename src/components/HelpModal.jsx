// Стеклянная карточка с бегущим бликом портирована с 21st.dev:
// Glass Shine Card, автор Dhileep Kumar GM (@dhileepkumargm), MIT.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const PC_STEPS = [
  "Включите аппаратное ускорение: Chrome → Настройки → Система → «Использовать аппаратное ускорение (если доступно)» → перезапустите браузер.",
  "Обновите драйвер видеокарты с сайта производителя (NVIDIA, AMD, Intel).",
  "Проверьте в режиме инкогнито: если там плавно — виновато одно из расширений.",
  "В Safari: Настройки → Дополнения, отключите тяжёлые расширения и обновите macOS.",
];

const PHONE_STEPS = [
  "Закройте лишние вкладки и приложения — освободите память.",
  "Обновите браузер (Chrome или Safari) до последней версии.",
  "Отключите режим энергосбережения: он ограничивает работу графики.",
  "Если не помогло — попробуйте открыть сайт в другом браузере.",
];

const NOTE =
  "Если устройство очень старое или это удалённый рабочий стол, аппаратного ускорения может не быть. Сайт останется рабочим, но сцена будет двигаться медленнее — так устроен браузер, а не сайт.";

export default function HelpModal({ open, onClose }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement;

    const onKey = (e) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      // Держим фокус внутри диалога: Tab с последнего элемента уводит на первый,
      // Shift+Tab с первого — на последний.
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = [
        ...dialog.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ),
      ].filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      returnFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-[glass-fade_0.3s_ease-out] items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="relative w-full max-w-[560px] animate-[glass-in_0.45s_cubic-bezier(0.23,1,0.32,1)] overflow-hidden rounded-[26px] border border-white/25 bg-white/[0.07] text-white shadow-[inset_2px_1px_6px_rgba(255,255,255,0.18),0_40px_90px_-24px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Монохромные шары и бегущий блик */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]">
          <span className="absolute -right-12 -top-12 size-48 animate-[glass-float_14s_ease-in-out_infinite_alternate] rounded-full bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.95),rgba(255,255,255,0.28)_42%,rgba(255,255,255,0.04)_72%,transparent_100%)] opacity-70 blur-[1px]" />
          <span className="absolute -bottom-16 -left-12 size-56 animate-[glass-float_18s_ease-in-out_infinite_alternate-reverse] rounded-full bg-[radial-gradient(circle_at_62%_35%,rgba(255,255,255,0.65),rgba(255,255,255,0.14)_46%,transparent_76%)] opacity-60 blur-[2px]" />
          <span className="absolute right-16 top-28 size-16 rounded-full border border-white/15 bg-white/[0.03]" />
          <span className="absolute left-0 top-0 h-2.5 w-[150%] rotate-[50deg] animate-[glass-shine_10s_infinite] bg-white/50 blur-[30px]" />
        </div>

        <div className="relative max-h-[85svh] overflow-y-auto p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">Помощь</p>
              <h2 id="help-title" className="mt-3 text-2xl leading-tight tracking-tight text-white">
                Сайт работает медленно?
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full border border-white/20 bg-white/5 text-white/70 backdrop-blur-md transition-colors hover:border-white/45 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-white/60">
            Первый экран — это 3D-сцена. Если она тормозит, чаще всего дело в настройках
            устройства или браузера, а не в самом сайте.
          </p>

          <section className="mt-7">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="grid size-6 place-items-center rounded-full border border-white/25 bg-white/10 text-[11px] font-bold text-white backdrop-blur-md">ПК</span>
              Компьютер
            </h3>
            <ol className="mt-3 space-y-2.5">
              {PC_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3 text-[13px] leading-relaxed text-white/70">
                  <span className="shrink-0 tabular-nums text-white/35">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="grid size-6 place-items-center rounded-full border border-white/25 bg-white/10 text-[11px] font-bold text-white backdrop-blur-md">Т</span>
              Телефон
            </h3>
            <ol className="mt-3 space-y-2.5">
              {PHONE_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3 text-[13px] leading-relaxed text-white/70">
                  <span className="shrink-0 tabular-nums text-white/35">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/40">{NOTE}</p>
        </div>
      </div>
    </div>,
    document.body
  );
}
