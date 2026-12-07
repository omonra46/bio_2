import ArcGallery from "./ArcGallery.jsx";

/*
 * Витрина «Стек» — WebGL-лента технологий.
 * Сейчас это заглушки с фото из демо компонента; когда появятся реальные
 * работы — замените ITEMS на свои проекты (image, title, caption, href —
 * клик поведёт по ссылке).
 */

const ITEMS = [
  {
    image: "https://reacthive.dev/library/photos/violet-blur.webp",
    title: "HTML",
    caption: "Разметка — скелет любой веб-страницы.",
  },
  {
    image: "https://reacthive.dev/library/photos/orange-dancers.webp",
    title: "CSS",
    caption: "Стили и сетки: как сайт выглядит и адаптируется.",
  },
  {
    image: "https://reacthive.dev/library/photos/spinning-dress.webp",
    title: "JavaScript",
    caption: "Логика на клиенте: интерактив, анимации, всё живое.",
  },
  {
    image: "https://reacthive.dev/library/photos/green-dancer.webp",
    title: "Python",
    caption: "Скрипты, автоматизация и путь к бэкенду.",
  },
  {
    image: "https://reacthive.dev/library/photos/beach-blur.webp",
    title: "React",
    caption: "Компонентный фронтенд — на нём собран и этот сайт.",
  },
  {
    image: "https://reacthive.dev/library/photos/stage-dancers.webp",
    title: "Tailwind",
    caption: "Утилитарные стили: быстро и без лишнего CSS.",
  },
  {
    image: "https://reacthive.dev/library/photos/neon-crowd.webp",
    title: "TypeScript",
    caption: "JavaScript со строгими типами для больших проектов.",
  },
  {
    image: "https://reacthive.dev/library/photos/yellow-walk.webp",
    title: "Git",
    caption: "Версии и история кода — must have каждого проекта.",
  },
];

export default function Showcase() {
  return (
    <ArcGallery
      items={ITEMS}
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
