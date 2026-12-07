export default function Hero() {
  return (
    <section id="hero" className="flex min-h-[80vh] items-center text-center">
      <div className="mx-auto max-w-[1000px] px-5">
        <p className="reveal font-semibold text-white">Привет, меня зовут omonra 👋</p>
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
      </div>
    </section>
  );
}
