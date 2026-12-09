/*
 * Услуги — bento-сетка (по мотивам FUIBentoGridDark от KinfeMichael Tariku, MIT).
 * Две большие карточки услуг с ценами + маленькие ячейки: сроки, честная цена, заказ.
 * Монохром: вместо фото — тонкие паттерны (сетка, точки, полосы).
 */

// Паттерны для верхней части карточек (ч/б)
const GRAPHICS = {
  grid: {
    backgroundImage:
      "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)",
    backgroundSize: "34px 34px",
  },
  dots: {
    backgroundImage: "radial-gradient(rgba(255,255,255,.14) 1.1px, transparent 1.4px)",
    backgroundSize: "22px 22px",
  },
  lines: {
    backgroundImage:
      "repeating-linear-gradient(135deg, rgba(255,255,255,.07) 0px, rgba(255,255,255,.07) 2px, transparent 2px, transparent 18px)",
  },
};

function Pattern({ type, children }) {
  return (
    <div className="absolute inset-0" style={GRAPHICS[type]}>
      <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_100%,rgba(255,255,255,.08),transparent_70%)]" />
      {children}
    </div>
  );
}

function BentoCard({ eyebrow, title, description, price, graphic, className = "" }) {
  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-lg bg-[#141414] shadow-sm ring-1 ring-white/15 ${className}`}
    >
      {/* верх: паттерн — высота адаптивна */}
      <div className="relative h-[14rem] shrink-0 sm:h-[18rem] lg:h-[22rem]">{graphic}</div>
      {/* низ: стеклянный блок поверх паттерна */}
      <div className="relative z-20 isolate mt-[-70px] flex min-h-[13rem] flex-col p-6 backdrop-blur-xl sm:p-8">
        <p className="text-xs uppercase tracking-[0.18em] text-white/50">{eyebrow}</p>
        <h3 className="mt-1 text-xl font-medium tracking-tight sm:text-2xl">{title}</h3>
        <p className="mt-2 max-w-[600px] text-sm leading-6 text-[#a3a3a3]">{description}</p>
        {price && (
          <p className="mt-auto pt-4 text-[clamp(1.75rem,5vw,2.5rem)] font-semibold leading-none tracking-tight">
            {price}
          </p>
        )}
      </div>
    </div>
  );
}

export default function Services() {
  return (
    <section id="services" className="bg-black px-5 py-[90px]">
      <div className="mx-auto max-w-[1000px]">
        {/* заголовок */}
        <div className="mb-10">
          <h2 className="reveal font-[Space_Grotesk] text-[clamp(1.8rem,4.5vw,2.75rem)] tracking-tight">
            Услуги
          </h2>
          <p className="reveal mt-2 max-w-2xl text-lg text-[#a3a3a3]">
            Я начинающий разработчик — поэтому цены честные и низкие, а опыт есть по каждому пункту.
          </p>
        </div>

        {/* bento-сетка */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-6 lg:grid-rows-2">
          <BentoCard
            eyebrow="Услуга 01"
            title="Создание сайта"
            description="Сайт-визитка, лендинг или портфолио: адаптив под телефон, запуск на хостинге. От идеи до готовой ссылки — сделаю сам и покажу процесс."
            price="2 000 ₽"
            graphic={
              <Pattern type="grid">
                <span className="absolute bottom-6 left-8 font-[Space_Grotesk] text-[clamp(4rem,10cqw,7rem)] font-bold leading-none text-white/90">
                  {"</>"}
                </span>
              </Pattern>
            }
            className="lg:col-span-3 lg:rounded-tl-4xl"
          />

          <BentoCard
            eyebrow="Услуга 02"
            title="Создание Telegram-бота"
            description="Приём заявок, напоминания, рассылки, кнопки и меню. Бот под вашу задачу — без лишнего функционала и лишних трат."
            price="700 ₽"
            graphic={
              <Pattern type="dots">
                <span className="absolute bottom-6 left-8 font-[Space_Grotesk] text-[clamp(4rem,10cqw,7rem)] font-bold leading-none text-white/90">
                  ✈
                </span>
              </Pattern>
            }
            className="lg:col-span-3 lg:rounded-tr-4xl"
          />

          <BentoCard
            eyebrow="Сроки"
            title="Быстро, не месяцами"
            description="Сайт: 3–5 дней. Бот: 1–2 дня. ИИ-видео: 1 день. Созваниваемся, фиксируем задачу — и я уже пишу код."
            graphic={<Pattern type="lines" />}
            className="lg:col-span-2 lg:rounded-bl-4xl"
          />

          <BentoCard
            eyebrow="Почему дёшево"
            title="Набираю опыт и отзывы"
            description="Не студия с наценкой, а начинающий разработчик: цена низкая, старание — максимальное. Всё покажу и объясню простым языком."
            graphic={<Pattern type="dots" />}
            className="lg:col-span-2"
          />

          <BentoCard
            eyebrow="Как заказать"
            title="Просто напишите"
            description="Расскажите идею в Telegram — обсудим, я предложу вариант и сроки. Дальше — работа и готовый результат."
            graphic={
              <Pattern type="grid">
                <a
                  href="#contacts"
                  className="absolute bottom-6 left-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-transform hover:-translate-y-0.5"
                >
                  Написать →
                </a>
              </Pattern>
            }
            className="lg:col-span-2 lg:rounded-br-4xl"
          />
        </div>
      </div>
    </section>
  );
}
