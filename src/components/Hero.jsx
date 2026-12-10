import AsteroidBeltPlanet from "./AsteroidBeltPlanet.jsx";

const ArrowIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="h-4 w-4"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function Hero() {
  return (
    <div id="hero">
      <AsteroidBeltPlanet
        height="calc(100svh - 3.67rem)"
        params={{
          ink: "#f5f5f5",
          background: "#000000",
          center: [0.68, 0.46],
          roll: 26,
        }}
        aria-label="Планета с поясом астероидов — визуал mm6"
      >
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-start bg-gradient-to-t from-black/85 via-black/35 to-transparent p-6 pb-8 sm:p-10 sm:pb-12">
          <p className="w-fit text-[11px] uppercase tracking-[0.3em] opacity-55">
            mm6
          </p>
          <h1
            data-shatter
            className="mt-3 w-fit text-[clamp(34px,5.5vw,72px)] uppercase leading-[0.92] tracking-tight"
            style={{ fontFamily: "'Archivo Black', 'Arial Black', sans-serif" }}
          >
            Нужен сайт?
            <br />
            Сделаю.
          </h1>
          <p className="mt-5 max-w-[34em] text-[15px] leading-relaxed opacity-75">
            Сайты и приложения под ключ. Расскажите идею — напишу код.
          </p>
          <a
            href="https://t.me/mm6_hello"
            target="_blank"
            rel="noreferrer"
            className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-[#f5f5f5] px-6 py-3 text-[15px] font-semibold text-black no-underline transition-transform hover:-translate-y-0.5"
          >
            Обсудить проект
            <ArrowIcon />
          </a>
        </div>
      </AsteroidBeltPlanet>
    </div>
  );
}
