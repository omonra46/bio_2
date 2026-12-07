import ArcGallery from "./ArcGallery.jsx";

/*
 * Витрина «Стек» — WebGL-лента технологий.
 * Карточки-постеры: индекс, термин (Space Grotesk), идеограмма-глиф, точечный паттерн.
 * Когда появятся реальные работы — переключите режим на фото-проекты
 * (уберите termCards, добавьте image/href в элементы).
 */

const TERMS = [
  { title: "HTML", glyph: "</>" },
  { title: "CSS", glyph: "{ }" },
  { title: "JavaScript", glyph: "{;}" },
  { title: "Python", glyph: "λ" },
  { title: "React", glyph: "react" },
  { title: "Tailwind", glyph: "≈" },
  { title: "TypeScript", glyph: "{T}" },
  { title: "Git", glyph: "git" },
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

      {/* мягкий переход к чёрному фону «Контактов» */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-t from-black to-transparent"
      />
    </ArcGallery>
  );
}
