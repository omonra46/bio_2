import PendulumHero from "./PendulumHero.jsx";

const QUESTIONS = ["НУЖЕН\nСАЙТ?", "ХОЧЕШЬ\nПРИЛОЖЕНИЕ?", "ЕСТЬ\nИДЕЯ?"];
const ANSWERS = ["СДЕЛАЮ.", "НАПИШУ.", "ВОПЛОЩУ."];

export default function Hero() {
  return (
    <div id="hero">
      <PendulumHero
        brand="omonra"
        questions={QUESTIONS}
        answers={ANSWERS}
        tagline="Сайты и приложения под ключ. Расскажите идею — напишу код."
        ctaLabel="Обсудить проект"
        ctaHref="#contacts"
        height="100svh"
      />
    </div>
  );
}
