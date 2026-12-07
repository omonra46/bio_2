import ArcGallery from "./ArcGallery.jsx";

/*
 * Витрина «Стек» — WebGL-лента технологий.
 * Чёрные карточки с терминами строгим моношрифтом.
 * Когда появятся реальные работы — переключите режим на фото-проекты
 * (уберите termCards, добавьте image/href в элементы).
 */

const TERMS = [
  { title: "HTML" },
  { title: "CSS" },
  { title: "JavaScript" },
  { title: "Python" },
  { title: "React" },
  { title: "Tailwind" },
  { title: "TypeScript" },
  { title: "Git" },
];

export default function Showcase() {
  return (
    <ArcGallery
      items={TERMS}
      termCards
      curve={1}
      split={1}
      parallax={1}
      accent="#f2f2f2"
      ink="rgba(242,242,242,0.6)"
      titleWeight={400}
      captionWeight={300}
      className="bg-[#111111]"
      cursor={
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f2f2f2] text-[12px] font-semibold text-[#111111] shadow-[0_16px_36px_-12px_rgba(0,0,0,0.7)]">
          Стек
        </span>
      }
    >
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
