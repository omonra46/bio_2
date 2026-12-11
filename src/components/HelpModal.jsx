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

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="max-h-[85svh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#262626] bg-[#0a0a0a] p-6 text-white shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">Помощь</p>
            <h2 id="help-title" className="mt-3 text-2xl leading-tight tracking-tight">
              Сайт работает медленно?
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full border border-white/15 bg-transparent text-white/70 transition-colors hover:border-white/40 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
            <span className="grid size-6 place-items-center rounded-full bg-white text-[11px] font-bold text-black">ПК</span>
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
            <span className="grid size-6 place-items-center rounded-full bg-white text-[11px] font-bold text-black">Т</span>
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
    </div>,
    document.body
  );
}
