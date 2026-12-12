import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Nos boutiques", description: "BOBSPORT à Angré, Zone 4 et Valon. Retrait gratuit des commandes en ligne." };

/** Numéro au format international pour wa.me (225 + 10 chiffres). */
function waNumber(n: string) {
  const d = n.replace(/\D/g, "");
  return d.startsWith("225") ? d : `225${d}`;
}

export default async function StoresPage() {
  const stores = await prisma.store.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }] });
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10">
      <h1 className="display text-5xl sm:text-7xl md:text-9xl">Nos boutiques</h1>
      <p className="mt-4 text-lg max-w-xl">Venez essayer, échanger une taille ou retirer gratuitement votre commande en ligne, prête sous 24 h.</p>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {stores.map((s) => (
          <article key={s.id} className="rounded-3xl bg-card p-8">
            <h2 className="display text-5xl sm:text-6xl">{s.area.split(",")[0]}</h2>
            <p className="text-muted">{s.area}</p>
            <dl className="mt-8 space-y-3">
              <div><dt className="text-sm text-muted">Adresse</dt><dd>{s.address}</dd></div>
              <div><dt className="text-sm text-muted">Horaires</dt><dd>{s.hours}</dd></div>
              <div><dt className="text-sm text-muted">Téléphone</dt><dd><a href={`tel:${s.phone.replace(/\s/g, "")}`} className="font-semibold underline underline-offset-4">{s.phone}</a></dd></div>
              {s.whatsapp && (
                <div><dt className="text-sm text-muted">WhatsApp</dt><dd><a href={`https://wa.me/${waNumber(s.whatsapp)}`} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">{s.whatsapp}</a></dd></div>
              )}
            </dl>
            <a className="btn btn-dark mt-8" target="_blank" rel="noreferrer" href={s.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`BOBSPORT ${s.area} Abidjan`)}`}>Itinéraire</a>
          </article>
        ))}
      </div>
    </div>
  );
}
