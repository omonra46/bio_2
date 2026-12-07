import SonarGrid from "./SonarGrid.jsx";

export default function Hero() {
  return (
    <SonarGrid
      id="hero"
      className="flex min-h-[max(560px,100svh)] w-full flex-col bg-black"
      pingArea={[0.22, 0.18, 0.78, 0.82]}
    >
      {/* Мягкая затемняющая «лужа» под текстом, чтобы он читался поверх колец */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_34%_30%_at_50%_50%,rgba(0,0,0,0.85)_0%,transparent_100%)]"
      />

      <div className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col items-center justify-center px-5 py-24 text-center">
        <p className="reveal font-semibold text-white">
          Привет, меня зовут omonra 👋
        </p>
        <h1 className="reveal mt-3 mb-3 text-[clamp(2rem,6vw,3.5rem)] font-extrabold leading-tight">
          Я — <span className="text-white">веб-разработчик</span>
        </h1>
        <p className="reveal mx-auto mb-8 max-w-[520px] text-[#a3a3a3]">
          Делаю сайты и приложения. Здесь вы можете посмотреть мои работы и связаться со мной.
        </p>
        <div className="reveal flex flex-wrap justify-center gap-4">
          <a
            href="#contacts"
            className="inline-block rounded-xl bg-white px-7 py-3 font-semibold text-black no-underline transition-transform hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(255,255,255,0.25)]"
          >
            Связаться
          </a>
          <a
            href="#works"
            className="inline-block rounded-xl border border-[#262626] px-7 py-3 font-semibold text-white no-underline transition-all hover:-translate-y-0.5 hover:border-white"
          >
            Смотреть работы
          </a>
        </div>
        <p className="reveal mt-8 text-xs text-[#a3a3a3]">
          Кликните по фону — сетка ответит 📡
        </p>
      </div>
    </SonarGrid>
  );
}
