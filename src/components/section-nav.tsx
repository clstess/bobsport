import Link from "next/link";

type L = { href: string; title: string; hint: string };

/** Liens « Précédent / Suivant » entre les grandes pages du site. */
export function SectionNav({ prev, next }: { prev?: L; next?: L }) {
  return (
    <nav aria-label="Pages voisines" className="mx-auto max-w-7xl px-4 mt-24 grid gap-4 sm:grid-cols-2">
      {prev ? (
        <Link href={prev.href} className="group rounded-3xl bg-card p-6 border border-line hover:border-ink">
          <span className="text-sm text-muted">Précédent</span>
          <span className="block display text-4xl mt-1 group-hover:underline underline-offset-4">{prev.title}</span>
          <span className="text-muted">{prev.hint}</span>
        </Link>
      ) : <span />}
      {next && (
        <Link href={next.href} className="group rounded-3xl bg-ink text-white p-6 sm:text-right">
          <span className="text-sm text-white/60">Suivant</span>
          <span className="block display text-4xl mt-1 group-hover:underline underline-offset-4">{next.title}</span>
          <span className="text-white/70">{next.hint}</span>
        </Link>
      )}
    </nav>
  );
}
