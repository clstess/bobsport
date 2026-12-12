import { Breadcrumb } from "./breadcrumb";

/** Mise en page commune des pages légales : titre, date, sommaire, sections numérotées. */
export function LegalPage({ title, intro, updated, sections }: {
  title: string; intro?: React.ReactNode; updated: string;
  sections: { id: string; title: string; body: React.ReactNode }[];
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <Breadcrumb items={[{ label: title }]} />
      <header className="mt-8 max-w-3xl">
        <h1 className="display text-[clamp(2.25rem,11vw,3.75rem)] md:text-8xl">{title}</h1>
        <p className="mt-4 text-sm text-muted">Dernière mise à jour : {updated}</p>
        {intro && <div className="mt-6 text-lg">{intro}</div>}
      </header>
      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Sommaire" className="lg:sticky lg:top-36 self-start">
          <p className="text-sm font-bold">Sommaire</p>
          <ol className="mt-3 space-y-2 text-sm">
            {sections.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`} className="text-muted hover:text-ink hover:underline underline-offset-4">{i + 1}. {s.title}</a></li>
            ))}
          </ol>
        </nav>
        <div className="min-w-0 max-w-3xl space-y-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className="scroll-mt-36">
              <h2 id={`${s.id}-t`} className="text-2xl font-bold">{i + 1}. {s.title}</h2>
              <div className="legal-text mt-4 space-y-3 leading-relaxed text-[#2a2e36]">{s.body}</div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
