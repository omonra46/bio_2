import GlassFolder from "./GlassFolder.jsx";

const FOLDERS = [
  {
    id: "sites",
    label: "Сайты",
    art: "aurora",
    seed: 3,
    appearDelay: 0,
    placeholder: { name: "Проектов пока нет", meta: "скоро появятся", art: "aurora" },
  },
  {
    id: "apps",
    label: "Приложения",
    art: "glacier",
    seed: 7,
    appearDelay: 140,
    placeholder: { name: "Проектов пока нет", meta: "скоро появятся", art: "glacier" },
  },
  {
    id: "video",
    label: "Видео",
    art: "dusk",
    seed: 11,
    appearDelay: 280,
    placeholder: { name: "Проектов пока нет", meta: "скоро появятся", art: "dusk" },
  },
];

export default function Works() {
  return (
    <section id="works" className="relative overflow-hidden bg-[#141414] py-[90px]">
      {/* «Стол» под папки — точечный паттерн */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-white opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(currentColor 1.1px, transparent 1.4px)",
          backgroundSize: "22px 22px",
        }}
      />

      {/* мягкий переход от чёрного фона «Обо мне» */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[140px] bg-gradient-to-b from-black to-transparent"
      />

      <div className="relative mx-auto max-w-[1000px] px-5">
        <h2 className="reveal mb-12 text-[clamp(1.5rem,4vw,2.2rem)] font-extrabold">
          Работы
        </h2>

        <div className="grid grid-cols-1 items-end justify-items-center gap-x-10 gap-y-12 md:grid-cols-3">
          {FOLDERS.map((folder) => (
            <GlassFolder
              key={folder.id}
              label={folder.label}
              tone="dark"
              art={folder.art}
              seed={folder.seed}
              action="none"
              width={300}
              appearDelay={folder.appearDelay}
              files={[folder.placeholder]}
            />
          ))}
        </div>

        <p className="reveal mt-12 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-[#a3a3a3]">
          Наведите — папка наклонится · Кликните — откроется
        </p>
      </div>
    </section>
  );
}
