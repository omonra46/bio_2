/*
 * Услуги — чередующиеся feature-строки по мотивам Feature UI Row
 * от Sajad Entesari (21st.dev, MIT). Адаптация под монохромную тему проекта.
 * Контур карточек подсвечен Border Beam (appica-dev, MIT).
 */

import { useEffect, useRef, useState } from "react";
import BorderBeam from "./BorderBeam.jsx";
import DecryptText from "./DecryptText.jsx";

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
    <div className="relative w-full max-w-[620px]">
      <BorderBeam
        length={12}
        thickness={2}
        speed={6}
        className="rounded-xl border border-white/10 bg-white/[0.06] p-2.5 backdrop-blur-md transition-transform duration-500 hover:-translate-y-1"
      >
        <div className="rounded-lg bg-[#f5f5f5] p-6 text-black">
          <p className="pb-4 text-base">Ваш новый сайт</p>
          <ul>
            {WEBSITE_STEPS.map((step) => (
              <li key={step.label} className="flex items-center justify-between gap-4 border-t border-black/[0.07] py-3.5 text-sm">
                <span className="flex items-center gap-2.5 text-black/65">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-black text-white">
                    <CheckIcon />
                  </span>
                  {step.label}
                </span>
                <span className="shrink-0 text-black">{step.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </BorderBeam>
    </div>
  );
}

function BotIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4" aria-hidden="true">
      <rect x="4.5" y="8" width="15" height="11" rx="3.5" />
      <path d="M12 4.5V8" strokeLinecap="round" />
      <path d="M9.5 13h.01M14.5 13h.01" strokeLinecap="round" strokeWidth="2.4" />
      <path d="M9.5 16.2h5" strokeLinecap="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden="true">
      <path d="M12 4.5 18.5 11H14v8.5h-4V11H5.5L12 4.5Z" />
    </svg>
  );
}

const BOT_REPLIES = ["Перенести заявку", "Отменить", "Позвать менеджера"];

function BotVisual() {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState([]);
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [sent]);

  function handleSubmit(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setSent((messages) => [...messages, text]);
    setDraft("");
  }

  return (
    <BorderBeam
      length={14}
      thickness={2}
      speed={7}
      delay={-2}
      className="w-full max-w-[640px] rounded-xl border border-white/10 bg-black/70 p-8 text-white backdrop-blur-md transition-transform duration-500 hover:-translate-y-1"
    >
      <div className="overflow-hidden rounded-lg bg-white/[0.04]">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f5f5f5] text-black">
            <BotIcon />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm">Ваш бот</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/40">
              <span className="size-1.5 shrink-0 rounded-full bg-white/70" aria-hidden="true" />
              на связи 24/7
            </span>
          </span>
        </div>

        <div
          ref={listRef}
          aria-live="polite"
          className="max-h-[260px] space-y-2 overflow-y-auto px-4 py-4 text-sm [scrollbar-color:rgba(255,255,255,0.25)_transparent] [scrollbar-width:thin]"
        >
          <p className="w-fit max-w-[85%] rounded-2xl rounded-tl-sm bg-[#1a1a1a] px-3.5 py-2.5 text-white/90">
            Привет! Чем могу помочь?
          </p>
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-[#f5f5f5] px-3.5 py-2.5 text-black">
            Хочу записаться на завтра
          </p>
          <p className="w-fit max-w-[85%] rounded-2xl rounded-tl-sm bg-[#1a1a1a] px-3.5 py-2.5 text-white/90">
            Готово: записал вас на 12:00
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {BOT_REPLIES.map((reply) => (
              <span key={reply} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70">
                {reply}
              </span>
            ))}
          </div>
          {sent.map((text, index) => (
            <p
              key={index}
              className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-[#f5f5f5] px-3.5 py-2.5 text-black"
            >
              {text}
            </p>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-white/10 px-4 py-3">
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Сообщение…"
            aria-label="Сообщение боту"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-full bg-white/[0.06] px-3.5 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus-visible:bg-white/10"
          />
          <button
            type="submit"
            aria-label="Отправить сообщение"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f5f5f5] text-black transition-opacity duration-200 hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </BorderBeam>
  );
}

const RKO_STEPS = [
  { label: "Разбор условий и тарифов", value: "Простым языком" },
  { label: "Подготовка заявки", value: "Вместе" },
  { label: "Подача документов", value: "Пошагово" },
  { label: "Подключение РКО", value: "Без суеты" },
];

function RkoVisual() {
  return (
    <div className="relative mt-14 w-full max-w-[600px]">
      <div className="absolute -right-1 -top-20 z-10 rounded-[10px] border border-white/10 bg-black px-5 py-4 text-white shadow-2xl md:-right-10">
        <div className="font-[Space_Grotesk] text-2xl font-light leading-none tracking-tight">ИП и малый бизнес</div>
        <p className="mt-2 text-[13px] text-white/50">помощь с подключением</p>
      </div>

      <BorderBeam
        length={12}
        thickness={2}
        speed={8}
        delay={-4}
        className="rounded-xl border border-white/10 bg-white/[0.06] p-2.5 backdrop-blur-md transition-transform duration-500 hover:-translate-y-1"
      >
        <div className="rounded-lg bg-[#f5f5f5] p-6 text-black">
          <p className="pb-4 text-base">Понятный план подключения</p>
          <ul>
            {RKO_STEPS.map((step) => (
              <li key={step.label} className="flex flex-col gap-2 border-t border-black/[0.07] py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="flex items-center gap-2.5 text-black/65">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-black text-white">
                    <CheckIcon />
                  </span>
                  {step.label}
                </span>
                <span className="shrink-0 pl-6 text-black sm:pl-0 sm:text-right">{step.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </BorderBeam>
    </div>
  );
}

function AiVideoVisual() {
  return (
    <div className="flex w-full max-w-[640px] items-center justify-center gap-4 sm:gap-8">
      <BorderBeam
        length={16}
        thickness={2}
        speed={5}
        className="aspect-[9/16] w-[160px] shrink-0 rounded-[22px] border border-white/20 bg-black p-1.5 shadow-2xl sm:w-[210px]"
      >
        <div className="relative flex h-full flex-col overflow-hidden rounded-[16px] bg-[#f5f5f5] p-4 text-black">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.16em]">
            <span>AI / VIDEO</span>
            <span>9:16</span>
          </div>
          <div className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black text-white shadow-lg">
            <svg viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 size-5" aria-hidden="true">
              <path d="m8 5 11 7-11 7V5Z" />
            </svg>
          </div>
          <div className="mt-auto">
            <p className="text-sm font-semibold">Ваш продукт</p>
            <div className="mt-2 h-1 w-full rounded-full bg-black/15" />
            <div className="mt-1.5 h-1 w-2/3 rounded-full bg-black/15" />
          </div>
        </div>
      </BorderBeam>

      <div className="min-w-0 flex-1">
        <p className="text-base text-white/85">Ролик под вашу задачу</p>
        <div className="mt-4 space-y-2.5">
          <div className="rounded-lg border border-white/10 bg-white/[0.06] px-4 py-3.5">
            <p className="text-sm text-white">Истории</p>
            <p className="mt-0.5 text-xs text-white/45">Вертикальный формат</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.06] px-4 py-3.5">
            <p className="text-sm text-white">Реклама</p>
            <p className="mt-0.5 text-xs text-white/45">Акцент на продукте</p>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-xs text-white/50">
          <span className="rounded bg-[#f5f5f5] px-1.5 py-0.5 text-black">1 день</span>
          на готовый ролик
        </p>
      </div>
    </div>
  );
}

function ContactBanner() {
  return (
    <aside className="reveal relative overflow-hidden rounded-xl border border-white/10 bg-[#141414] px-6 py-8 sm:px-8 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-12 md:px-10 md:py-10" aria-label="Стоимость и контакты">
      <VisualPattern />
      <div className="relative">
        <p className="flex items-center gap-2 text-sm text-white/50">
          <span className="h-px w-5 bg-white/35" aria-hidden="true" />
          Обсудим ваш проект
        </p>
        <h3 className="mt-4 font-[Space_Grotesk] text-[clamp(28px,4vw,42px)] font-normal leading-tight tracking-[-0.03em] text-[#f5f5f5]">
          Цена договорная
        </h3>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/55 sm:text-base">
          Стоимость зависит от задачи и объёма работы. Напишите — обсудим детали и заранее согласуем цену.
        </p>
      </div>

      <a
        href="https://t.me/mm6_hello"
        target="_blank"
        rel="noreferrer"
        className="group relative mt-7 flex min-w-0 items-center justify-between gap-5 rounded-xl bg-[#f5f5f5] px-5 py-4 text-black transition-transform duration-300 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:mt-0 md:min-w-[280px]"
        aria-label="Написать в Telegram: @mm6_hello"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-black text-white">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5" aria-hidden="true">
              <path d="m21 3-7.5 18-4.2-7.8L3 9.6 21 3Z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="m9.3 13.2 4.5-4.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-black/50">Telegram</span>
            <span className="mt-0.5 block truncate font-[Space_Grotesk] text-xl tracking-tight">@mm6_hello</span>
          </span>
        </span>
        <span className="transition-transform duration-300 group-hover:translate-x-1">
          <ArrowIcon />
        </span>
      </a>
    </aside>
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
          href="https://t.me/mm6_hello"
          target="_blank"
          rel="noreferrer"
          className="mt-7 inline-flex items-center gap-1 rounded-full border border-white/15 px-4 py-2 text-sm text-[#f5f5f5] transition-colors hover:bg-[#f5f5f5] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {cta}
          <ArrowIcon />
        </a>
      </div>

      <div className={`relative flex w-full items-center justify-center overflow-hidden px-5 py-16 lg:aspect-[7/5] lg:px-8 lg:py-0 ${reverse ? "lg:order-1" : ""}`}>
        <div className="relative flex w-full justify-center">{visual}</div>
      </div>
    </article>
  );
}

export default function Services() {
  return (
    <section id="services" className="bg-black px-5 py-[90px]">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-16 md:mb-20">
          <h2 className="reveal font-[Space_Grotesk] text-[clamp(1.8rem,4.5vw,2.75rem)] tracking-tight">
            Услуги
          </h2>
          <p className="reveal mt-2 max-w-2xl text-lg text-[#a3a3a3]">
            Веб-разработка, помощь с РКО и ИИ-видео — обсудим задачу и подберём понятный формат работы.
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
          <FeatureRow
            eyebrow="Для малого бизнеса и ИП"
            title="Подключение РКО"
            description="Помогу с расчётно-кассовым обслуживанием для малого и начинающего бизнеса или ИП. Разберём условия, подготовим заявку и пройдём подключение без лишней бюрократии."
            cta="Обсудить подключение"
            visual={<RkoVisual />}
          />
          <FeatureRow
            eyebrow="Истории и реклама"
            title="ИИ-видео"
            description="Создам короткие ИИ-видео для историй и рекламы: вертикальный формат, динамичный монтаж и акцент на вашем продукте. От идеи и сценария до готового ролика."
            cta="Обсудить видео"
            visual={<AiVideoVisual />}
            reverse
          />
        </div>

        <div className="mt-24 flex justify-center py-24 md:mt-32 md:py-32">
          <DecryptText
            as="p"
            text="внимание к деталям"
            trigger="inview"
            stagger={48}
            startDelay={250}
            loop={false}
            className="max-w-4xl text-center font-[Inter] text-[clamp(1.9rem,6vw,4.5rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#f5f5f5]"
          />
        </div>

        <div className="mt-20 md:mt-24">
          <ContactBanner />
        </div>
      </div>
    </section>
  );
}
