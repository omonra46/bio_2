const CONTACTS = [
  { href: "mailto:omonra@example.com", label: "✉️ omonra@example.com" },
  { href: "https://t.me/omonra", label: "Telegram", external: true },
  { href: "https://github.com/omonra46", label: "GitHub", external: true },
];

export default function Contacts() {
  return (
    <section id="contacts" className="py-[90px]">
      <div className="mx-auto max-w-[1000px] px-5">
        <h2 className="reveal mb-10 text-[clamp(1.5rem,4vw,2.2rem)] font-extrabold">
          Контакты
        </h2>
        <p className="reveal mb-6 text-[#a3a3a3]">Пишите — обсудим ваш проект.</p>
        <div className="reveal flex flex-wrap gap-3">
          {CONTACTS.map((contact) => (
            <a
              key={contact.href}
              href={contact.href}
              target={contact.external ? "_blank" : undefined}
              rel={contact.external ? "noopener" : undefined}
              className="rounded-full border border-[#262626] bg-[#101010] px-5 py-2.5 text-white no-underline transition-colors hover:border-white"
            >
              {contact.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
