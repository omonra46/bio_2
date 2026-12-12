/*
 * Border Beam — бегущий блик по контуру карточки.
 * Порт с 21st.dev от appica-dev (appica-ui, MIT):
 * https://github.com/appica-dev/appica-ui/tree/main/packages/react/src/components/border-beam
 * Адаптация под монохромную тему проекта (React без TS, без cn).
 */

const RING_MASK = "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)";

export default function BorderBeam({
  color = "#f5f5f5",
  length = 10,
  thickness = 1.5,
  speed = 6,
  delay = 0,
  className = "",
  style,
  children,
  ...props
}) {
  return (
    <div
      data-slot="border-beam"
      className={`relative ${className}`}
      style={{
        "--border-beam-duration": `${speed}s`,
        "--border-beam-delay": `${delay}s`,
        ...style,
      }}
      {...props}
    >
      {children}
      <span
        aria-hidden="true"
        data-slot="border-beam-ring"
        className="pointer-events-none absolute inset-0 rounded-[inherit] motion-safe:animate-border-beam motion-reduce:hidden"
        style={{
          background: `conic-gradient(from var(--border-beam-angle), transparent, ${color} ${length}%, transparent calc(${length}% * 1.2))`,
          padding: thickness,
          WebkitMask: RING_MASK,
          WebkitMaskComposite: "xor",
          mask: RING_MASK,
          maskComposite: "exclude",
        }}
      />
    </div>
  );
}
