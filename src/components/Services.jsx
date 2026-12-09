/*
 * Услуги — чередующиеся feature-строки по мотивам Feature UI Row
 * от Sajad Entesari (21st.dev, MIT). Адаптация под монохромную тему проекта.
 */

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4" aria-hidden="true">
      <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="size-2.5" aria-hidden="true">
      <path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function VisualPattern() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/4 opacity-30 [mask-image:linear-gradient(90deg,#000,transparent)]"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.35) 0 1px, transparent 1px 9px)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-1/4 opacity-30 [mask-image:linear-gradient(270deg,#000,transparent)]"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.35) 0 1px, transparent 1px 9px)" }}
      />
    </>
  );
}

const WEBSITE_STEPS = [
  { label: "Дизайн и структура", value: "Продумано" },
  { label: "Адаптив под телефон", value: "Готово" },
  { label: "Запуск на хостинге", value: "3–5 дней" },
  { label: "Передача доступов", value: "Включено" },
];

function WebsiteVisual() {
  return (
    <div className="relative mt-14 w-[min(380px,78vw)]">
      <div className="absolute -right-1 -top-20 z-10 rounded-[10px] border border-white/10 bg-black px-5 py-4 text-white shadow-2xl md:-right-10">
        <div className="font-[Space_Grotesk] text-4xl font-light leading-none tracking-tight">2 000 ₽</div>
        <p className="mt-2 text-[13px] text-white/50">фиксированная стоимость</p>
      </div>

      <div className="rounded-xl border border-white/15 bg-white/[0.06] p-2 backdrop-blur-md transition-transform duration-500 hover:-translate-y-1">
        <div className="rounded-lg bg-[#f5f5f5] p-4 text-black">
          <p className="pb-3 text-sm">Ваш новый сайт</p>
          <ul>
            {WEBSITE_STEPS.map((step) => (
              <li key={step.label} className="flex items-center justify-between gap-4 border-t border-black/[0.07] py-2.5 text-[13px]">
                <span className="flex items-center gap-2 text-black/65">
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-black text-white">
                    <CheckIcon />
                  </span>
                  {step.label}
                </span>
                <span className="shrink-0 text-black">{step.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function BotVisual() {
  return (
    <div className="w-[min(440px,80vw)] rounded-xl border border-white/15 bg-black/70 p-5 text-white backdrop-blur-md transition-transform duration-500 hover:-translate-y-1">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span>От идеи до запуска</span>
        <span className="shrink-0 text-white/50">1–2 дня</span>
      </div>

      <div className="mt-4 flex h-10 overflow-hidden rounded-md bg-white/10">
        <div className="flex h-full w-[35%] items-center bg-[#f5f5f5] px-3 text-xs text-black">
          <span className="truncate">Сценарий</span>
        </div>
        <div className="flex h-full w-[65%] items-center bg-[#8a8a8a] px-3 text-xs text-black">
          <span className="truncate">Код и запуск</span>
        </div>
      </div>
      <div className="mt-2 flex justify-between text-[11px] tabular-nums text-white/35" aria-hidden="true">
        <span>0</span>
        <span>1</span>
        <span>2</span>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[13px] leading-5 text-white/65">
        <span className="shrink-0 rounded bg-[#f5f5f5] px-1.5 py-0.5 text-[11px] text-black">700 ₽</span>
        фиксированная стоимость, без скрытых доплат
      </p>
    </div>
  );
}

function FeatureRow({ eyebrow, title, description, cta, visual, reverse = false }) {
  return (
    <article className={`reveal grid w-full items-center gap-10 lg:gap-14 ${reverse ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"}`}>
      <div className={`max-w-[440px] ${reverse ? "lg:order-2" : ""}`}>
        <p className="flex items-center gap-2 text-sm text-white/50">
          <span className="h-px w-5 bg-white/35" aria-hidden="true" />
          {eyebrow}
        </p>
        <h3 className="mt-6 font-[Space_Grotesk] text-[clamp(30px,3vw,44px)] font-normal leading-[1.1] tracking-[-0.03em] text-[#f5f5f5]">
          {title}
        </h3>
        <p className="mt-4 text-base leading-relaxed text-white/60">{description}</p>
        <a
          href="#contacts"
          className="mt-7 inline-flex items-center gap-1 rounded-full border border-white/15 px-4 py-2 text-sm text-[#f5f5f5] transition-colors hover:bg-[#f5f5f5] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {cta}
          <ArrowIcon />
        </a>
      </div>

      <div className={`relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#141414] px-5 py-16 lg:aspect-[7/5] lg:px-8 lg:py-0 ${reverse ? "lg:order-1" : ""}`}>
        <VisualPattern />
        <div className="relative">{visual}</div>
      </div>
    </article>
  );
}

export default function Services() {
  return (
    <section id="services" className="bg-black px-5 py-[90px]">
      <div className="mx-auto max-w-[1100px]">
        <div className="mb-16 md:mb-20">
          <h2 className="reveal font-[Space_Grotesk] text-[clamp(1.8rem,4.5vw,2.75rem)] tracking-tight">
            Услуги
          </h2>
          <p className="reveal mt-2 max-w-2xl text-lg text-[#a3a3a3]">
            Я начинающий разработчик — поэтому цены честные и низкие, а опыт есть по каждому пункту.
          </p>
        </div>

        <div className="flex flex-col gap-20 md:gap-24">
          <FeatureRow
            eyebrow="Сайт под ключ"
            title="Создание сайта"
            description="Сайт-визитка, лендинг или портфолио: адаптив под телефон и запуск на хостинге. От идеи до готовой ссылки — сделаю сам и покажу процесс."
            cta="Обсудить сайт"
            visual={<WebsiteVisual />}
          />
          <FeatureRow
            eyebrow="Автоматизация в Telegram"
            title="Создание Telegram-бота"
            description="Приём заявок, напоминания, рассылки, кнопки и меню. Соберу бота под вашу задачу — без лишнего функционала и лишних трат."
            cta="Обсудить бота"
            visual={<BotVisual />}
            reverse
          />
        </div>
      </div>
    </section>
  );
}
