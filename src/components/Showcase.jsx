import ArcGallery from "./ArcGallery.jsx";

/*
 * Витрина «Стек» — WebGL-лента технологий.
 * Карточки-постеры: индекс, термин (Space Grotesk), подпись, точечный паттерн.
 * Когда появятся реальные работы — переключите режим на фото-проекты
 * (уберите termCards, добавьте image/href в элементы).
 */

const TERMS = [
  { title: "HTML", caption: "структура страниц" },
  { title: "CSS", caption: "стили и сетки" },
  { title: "JavaScript", caption: "логика и интерактив" },
  { title: "Python", caption: "скрипты и автоматизация" },
  { title: "React", caption: "компонентный фронтенд" },
  { title: "Tailwind", caption: "утилитарные стили" },
  { title: "TypeScript", caption: "строгие типы" },
  { title: "Git", caption: "версии и история кода" },
];

export default function Showcase() {
  return (
    <ArcGallery
      items={TERMS}
      termCards
      curve={1}
      split={0.6}
      parallax={1}
      accent="#f2f2f2"
      ink="rgba(242,242,242,0.6)"
      titleWeight={400}
      captionWeight={300}
      className="bg-[#141414]"
      cursor={
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f2f2f2] text-[12px] font-semibold text-[#111111] shadow-[0_16px_36px_-12px_rgba(0,0,0,0.7)]">
          Стек
        </span>
      }
    >
      {/* «Стол» — тот же точечный паттерн и цвет, что в разделе работ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-white opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(currentColor 1.1px, transparent 1.4px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div className="absolute inset-x-0 top-0 mx-auto max-w-[1000px] px-5 pt-[9svh]">
        <h2 className="reveal text-[clamp(2rem,4vw,2.75rem)] font-medium leading-[1.09] tracking-[-0.025em]">
          Стек.{" "}
          <span className="hidden text-[#8e8e93] md:inline">Скролл или перетаскивание.</span>
          <span className="text-[#8e8e93] md:hidden">Свайпайте.</span>
        </h2>
      </div>
    </ArcGallery>
  );
}
