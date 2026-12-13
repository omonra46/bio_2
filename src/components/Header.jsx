import { useEffect, useState } from "react";
import HelpModal from "./HelpModal.jsx";

const LINKS = [
  { href: "#services", label: "Услуги" },
  { href: "#about", label: "Обо мне" },
  { href: "#contacts", label: "Контакты" },
];

// Знак «Орбита»: изображение из public/mm6-logo.jpg.
function OrbitMark({ className = "" }) {
  return (
    <img
      src="/mm6-logo.jpg"
      alt=""
      aria-hidden="true"
      className={`${className} object-contain`}
    />
  );
}

const LINK_CLASS =
  "relative text-[13px] text-[#a3a3a3] no-underline transition-colors hover:text-white after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-right after:scale-x-0 after:bg-white after:transition-transform after:duration-300 after:content-[''] hover:after:origin-left hover:after:scale-x-100";

export default function Header() {
  const [open, setOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-10 border-b transition-colors duration-300 ${
        scrolled
          ? "border-white/10 bg-black/80 backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[60px] max-w-[1000px] items-center justify-between px-5">
        <a href="#hero" className="group flex items-center gap-2.5 text-white no-underline">
          <OrbitMark className="size-11 shrink-0 transition-transform duration-700 group-hover:rotate-90" />
          <span className="font-[Space_Grotesk] text-[15px] font-semibold tracking-tight">mm6</span>
        </a>

        <div className="flex items-center gap-3 md:gap-6">
          <button
            type="button"
            title="Сайт работает медленно?"
            aria-label="Сайт работает медленно?"
            onClick={() => setHelpOpen(true)}
            className="grid size-7 shrink-0 place-items-center rounded-full border border-white/20 text-[11px] leading-none text-[#a3a3a3] transition-colors hover:border-white/60 hover:text-white"
          >
            ?
          </button>

          <nav className="hidden items-center gap-6 md:flex">
            {LINKS.map((link) => (
              <a key={link.href} href={link.href} className={LINK_CLASS}>
                {link.label}
              </a>
            ))}
          </nav>

          {/* Мобильный бургер */}
          <button
            type="button"
            className="flex cursor-pointer flex-col items-center justify-center gap-[5px] border-none bg-transparent p-1 md:hidden"
            aria-label={open ? "Закрыть меню" : "Меню"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
          >
            <span
              className={`block h-0.5 w-[20px] bg-white transition-transform duration-300 ${
                open ? "translate-y-[7px] rotate-45" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-[20px] bg-white transition-opacity duration-300 ${
                open ? "opacity-0" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-[20px] bg-white transition-transform duration-300 ${
                open ? "-translate-y-[7px] -rotate-45" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Мобильное меню */}
      <nav
        id="mobile-menu"
        inert={!open}
        className={`absolute left-0 right-0 top-full origin-top border-b border-white/10 bg-[#0a0a0a]/95 backdrop-blur-md transition-all duration-300 md:hidden ${
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-1 opacity-0"
        }`}
      >
        {LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="block px-5 py-4 text-[15px] text-[#a3a3a3] no-underline transition-colors hover:text-white"
            onClick={() => setOpen(false)}
          >
            {link.label}
          </a>
        ))}
      </nav>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </header>
  );
}
