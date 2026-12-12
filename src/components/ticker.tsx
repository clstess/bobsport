/** Bandeau qui défile en boucle. Le contenu est doublé pour que la boucle soit continue. */
export function Ticker({ items, dark = false, big = false, light = false }: { items: string[]; dark?: boolean; big?: boolean; light?: boolean }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <li key={i} className="flex items-center">
          <span className={big ? "display text-5xl md:text-7xl px-6 md:px-9" : "font-semibold px-5"}>{t}</span>
          <span className={big ? (light ? "text-xl text-ink/45" : "text-3xl") : "text-sm"} aria-hidden>✦</span>
        </li>
      ))}
    </ul>
  );
  const tone = dark ? "bg-ink text-white" : light ? "bg-[#c9ccd2] text-[#141a26] border-y border-[#b3b7be]" : "border-y-2 border-ink";
  return (
    <div className={`ticker overflow-hidden ${tone} ${big ? (light ? "py-4" : "py-5") : "py-3"}`}>
      <div className="ticker-track motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
