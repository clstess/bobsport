import Image from "next/image";
import Link from "next/link";

export type PromoBandData = {
  id?: string; kicker?: string | null; title: string; text?: string | null;
  ctaLabel?: string | null; href?: string | null; image?: string | null; bg: string; dark: boolean;
};

/** Encart publicitaire large : texte et bouton à gauche, visuel à droite. */
export function PromoBand({ promo, preview = false }: { promo: PromoBandData; preview?: boolean }) {
  const p = promo;
  const cta = p.ctaLabel && p.href;
  return (
    <article className={`relative overflow-hidden rounded-3xl grid sm:grid-cols-[1.3fr_1fr] min-h-56 ${p.dark ? "text-white" : "text-ink"}`} style={{ background: p.bg }}>
      <div className="relative z-10 flex flex-col justify-center gap-2 p-7 md:p-10">
        {p.kicker && <p className={`text-sm font-semibold ${p.dark ? "text-white/70" : "text-ink/60"}`}>{p.kicker}</p>}
        <h2 className="display text-4xl md:text-6xl">{p.title || "Titre de la pub"}</h2>
        {p.text && <p className={`max-w-md ${p.dark ? "text-white/85" : "text-ink/75"}`}>{p.text}</p>}
        {cta && (preview
          ? <span className={`btn mt-3 self-start ${p.dark ? "bg-white text-ink" : "btn-dark"}`}>{p.ctaLabel}</span>
          : <Link href={p.href!} className={`btn mt-3 self-start ${p.dark ? "bg-white text-ink hover:bg-white/85" : "btn-dark"}`}>{p.ctaLabel}</Link>)}
      </div>
      {p.image && (
        <div className="relative h-48 sm:h-auto">
          <Image src={p.image} alt="" fill sizes="(min-width: 640px) 40vw, 100vw" className="object-cover" />
        </div>
      )}
    </article>
  );
}
