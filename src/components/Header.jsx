import { useState } from "react";
import HelpModal from "./HelpModal.jsx";

const LINKS = [
  { href: "#services", label: "Услуги" },
  { href: "#about", label: "Обо мне" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <header className="sticky top-0 z-10 border-b border-[#262626] bg-black/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1000px] items-center justify-between px-5 py-4">
        <a href="#hero" className="font-extrabold text-white no-underline">
          mm6
        </a>

        {/* Мобильный бургер */}
        <button
          className="flex flex-col gap-1 bg-transparent border-none cursor-pointer md:hidden"
          aria-label="Меню"
          onClick={() => setOpen(!open)}
        >
          <span className="block h-0.5 w-[22px] bg-white" />
          <span className="block h-0.5 w-[22px] bg-white" />
          <span className="block h-0.5 w-[22px] bg-white" />
        </button>

        <nav
          className={`${
            open ? "flex" : "hidden"
          } fixed top-[60px] left-0 right-0 flex-col gap-0 bg-[#0a0a0a] border-b border-[#262626] md:static md:flex md:flex-row md:items-center md:gap-6 md:bg-transparent md:border-none`}
        >
          <button
            type="button"
            onClick={() => {
              setHelpOpen(true);
              setOpen(false);
            }}
            className="flex items-center gap-2 px-5 py-4 text-left text-[13px] text-[#a3a3a3] no-underline transition-colors hover:text-white md:px-0 md:py-0"
          >
            <span className="grid size-4 place-items-center rounded-full border border-current text-[10px] leading-none" aria-hidden="true">?</span>
            Сайт работает медленно?
          </button>
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-5 py-4 md:px-0 md:py-0 text-[#a3a3a3] no-underline transition-colors hover:text-white"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </header>
  );
}
