import Link from "next/link";

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
      <ol className="flex flex-wrap gap-1.5">
        <li><Link href="/" className="hover:underline">Accueil</Link></li>
        {items.map((it) => (
          <li key={it.label} className="flex gap-1.5">
            <span aria-hidden>›</span>
            {it.href ? <Link href={it.href} className="hover:underline">{it.label}</Link> : <span aria-current="page" className="text-ink">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
