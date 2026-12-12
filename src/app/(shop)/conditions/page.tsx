import type { Metadata } from "next";
import { SHIPPING_ZONES } from "@/lib/shipping";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Livraison, échanges et retours" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 space-y-10">
      <h1 className="display text-5xl sm:text-6xl md:text-8xl">Livraison, échanges et retours</h1>
      <section>
        <h2 className="font-bold text-xl mb-3">Livraison</h2>
        <p>Livraison en 24 à 48 h à Abidjan, 2 à 5 jours ouvrés à l&apos;intérieur du pays. Les frais dépendent de la ville et s&apos;affichent avant le paiement.</p>
        <table className="mt-4 w-full text-left">
          <tbody className="divide-y divide-line">
            {Object.entries(SHIPPING_ZONES).map(([z, p]) => (
              <tr key={z}><th className="py-2 font-normal">{z}</th><td className="py-2 text-right font-semibold">{formatPrice(p)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2 className="font-bold text-xl mb-3">Retrait en boutique</h2>
        <p>Gratuit à Angré, Zone 4 et Valon. Votre commande est prête sous 24 h ; présentez votre numéro de commande.</p>
      </section>
      <section>
        <h2 className="font-bold text-xl mb-3">Échanges et retours</h2>
        <p>Échange de taille ou de modèle sous 7 jours, en boutique, pour tout article non porté avec son étiquette. Les bijoux ne sont ni repris ni échangés pour raison d&apos;hygiène.</p>
      </section>
      <section>
        <h2 className="font-bold text-xl mb-3">Paiement</h2>
        <p>Paiement sécurisé par CinetPay : Orange Money, MTN MoMo, Moov Money et Wave. BOBSPORT n&apos;a jamais accès à votre code secret.</p>
      </section>
    </div>
  );
}
