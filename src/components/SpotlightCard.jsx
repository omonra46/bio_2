/*
 * Spotlight-карточка по мотивам Spotlight Card от Hossain Jahed (21st.dev, MIT).
 * Световое пятно следует за курсором; адаптировано под монохромную тему проекта.
 */

export default function SpotlightCard({ as: Tag = "div", className = "", children, ...props }) {
  const syncSpotlight = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  };

  return (
    <Tag
      {...props}
      className={`spotlight-card ${className}`}
      onPointerEnter={syncSpotlight}
      onPointerMove={syncSpotlight}
    >
      {children}
    </Tag>
  );
}
