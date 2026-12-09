import StepStack from "./StepStack.jsx";

/*
 * Услуги — скролл-сцена Step Stack.
 * Белая карточка при подлёте «заливается» чёрной инверсией.
 */

const SERVICES = [
  {
    title: "ИИ-видео и истории",
    line: "Сгенерирую видео или историю с помощью ИИ: сценарий, озвучка, картинка — для соцсетей, рекламы или поздравления.",
    price: "500 ₽",
  },
  {
    title: "Бот в Telegram",
    line: "Напишу бота под вашу задачу: приём заявок, напоминания, рассылки, кнопки и меню.",
    price: "700 ₽",
  },
  {
    title: "Сайт",
    line: "Соберу сайт-визитку, лендинг или портфолио — с адаптивом под телефон и запуском на хостинге.",
    price: "2 000 ₽",
  },
];

function ServiceCard({ index, service }) {
  return (
    <div className="h-full w-full bg-[var(--step-bg,#ffffff)] text-[var(--step-ink,#000000)] [container-type:size]">
      <div className="flex h-full flex-col px-[8cqw] pt-[11cqw] pb-[8cqw] font-[Space_Grotesk]">
        <span className="text-[30cqw] leading-[0.78] font-normal tracking-[-0.07em] text-[var(--step-accent,#000000)]">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="mt-auto text-[9cqw] leading-[1.02] font-medium tracking-[-0.035em]">
          {service.title}
        </span>
        <span className="mt-[2.5cqw] text-[4.6cqw] leading-[1.35] text-[var(--step-mute,#6e6e73)]">
          {service.line}
        </span>
        <span className="mt-[5cqw] text-[15cqw] leading-[1] font-medium tracking-[-0.04em] text-[var(--step-accent,#000000)]">
          {service.price}
        </span>
        <span className="mt-[6cqw] flex gap-[1.6cqw]">
          {SERVICES.map((_, i) => (
            <span
              key={i}
              className="h-[1.1cqw] flex-1 rounded-full"
              style={{
                background:
                  i <= index ? "var(--step-accent, #000000)" : "var(--step-track, rgba(10,10,11,0.1))",
              }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

export default function Services() {
  const steps = SERVICES.map((service, i) => ({
    label: `Услуга ${i + 1} из ${SERVICES.length}: ${service.title}. ${service.price}`,
    content: <ServiceCard index={i} service={service} />,
  }));

  return (
    <div id="services">
      <StepStack
        steps={steps}
        marquee="УСЛУГИ"
        length={SERVICES.length}
        tint="#000000"
        tintInk="#ffffff"
        marqueeClassName="text-[clamp(5rem,13vw,13rem)] leading-none font-light tracking-[-0.045em] text-white/90"
        className="bg-black"
      >
        <div className="absolute inset-0 bg-black" />
        <div className="absolute inset-x-[-20%] bottom-0 h-[70svh] bg-[radial-gradient(50%_60%_at_50%_100%,rgba(255,255,255,0.22),rgba(255,255,255,0.06)_50%,transparent_80%)]" />

        {/* шапка сцены */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto max-w-[1000px] px-5 pt-20 text-center">
          <h2 className="reveal text-[clamp(1.5rem,4vw,2.2rem)] font-extrabold">Что я сделаю</h2>
          <p className="reveal mt-3 text-[#a3a3a3]">
            Я начинающий разработчик — поэтому цены честные и низкие,
            <br className="hidden md:block" /> а к каждому заказу отношусь как к первому.
          </p>
        </div>
      </StepStack>
    </div>
  );
}
