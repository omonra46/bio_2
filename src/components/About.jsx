const SKILLS = ["HTML / CSS", "JavaScript", "React", "Ваша технология"];

export default function About() {
  return (
    <section id="about" className="py-[90px]">
      <div className="mx-auto max-w-[1000px] px-5">
        <h2 className="reveal mb-10 text-[clamp(1.5rem,4vw,2.2rem)] font-extrabold">
          Обо мне
        </h2>
        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-[1.5fr_1fr]">
          <div className="reveal">
            <p className="mb-4 text-[#a3a3a3]">
              Краткое описание о себе: кто вы, чем занимаетесь, что любите в своей работе.
              Это заглушка — замените на свой текст.
            </p>
            <p className="mb-4 text-[#a3a3a3]">Пара предложений об опыте и подходе к работе.</p>
          </div>
          <ul className="reveal flex flex-wrap gap-2.5 list-none p-0">
            {SKILLS.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-[#262626] bg-[#101010] px-4 py-2 text-sm"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
