"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useCart, cartSubtotal } from "@/store/cart";
import { formatPrice } from "@/lib/format";
import { createOrder } from "@/app/actions/checkout";

type Props = {
  stores: { id: string; name: string; area: string }[];
  zones: Record<string, number>;
  defaults: { name: string; email: string; phone: string };
  loggedIn: boolean;
};

export function CheckoutForm({ stores, zones, defaults, loggedIn }: Props) {
  const items = useCart((s) => s.items);
  const [mounted, setMounted] = useState(false);
  const [method, setMethod] = useState<"LIVRAISON" | "RETRAIT">("LIVRAISON");
  const [city, setCity] = useState("Abidjan");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="mt-10 h-96 rounded-3xl bg-card animate-pulse" />;
  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-3xl bg-card p-10">
        <p className="text-xl font-semibold">Votre panier est vide.</p>
        <Link href="/boutique" className="btn btn-primary mt-6">Voir la boutique</Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(items);
  const fee = method === "RETRAIT" ? 0 : zones[city] ?? 0;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const get = (k: string) => (f.get(k) as string | null) ?? undefined;
    start(async () => {
      const res = await createOrder({
        customerName: get("customerName")!, email: get("email")!, phone: get("phone")!,
        deliveryMethod: method, storeId: get("storeId"), city: get("city"), commune: get("commune"), address: get("address"), note: get("note"),
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      });
      if (!res.ok) { setError(res.error); return; }
      // Le panier est vidé sur la page de confirmation, une fois le paiement validé.
      window.location.href = res.paymentUrl;
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-10">
        {!loggedIn && (
          <p className="text-sm">Déjà client ? <Link href="/connexion?callbackUrl=/commande" className="font-semibold underline underline-offset-4">Connectez-vous</Link> pour retrouver vos commandes.</p>
        )}
        <section className="space-y-4">
          <h2 className="font-bold text-xl">Vos coordonnées</h2>
          <div>
            <label className="label" htmlFor="customerName">Nom complet</label>
            <input id="customerName" name="customerName" required defaultValue={defaults.name} autoComplete="name" className="field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" required defaultValue={defaults.email} autoComplete="email" className="field" />
            </div>
            <div>
              <label className="label" htmlFor="phone">Téléphone Mobile Money</label>
              <input id="phone" name="phone" type="tel" required defaultValue={defaults.phone} placeholder="07 00 00 00 00" autoComplete="tel" className="field" />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-bold text-xl">Livraison ou retrait</h2>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
            {([["LIVRAISON", "Livraison à domicile", "24–48 h à Abidjan"], ["RETRAIT", "Retrait en boutique", "Gratuit, prêt sous 24 h"]] as const).map(([v, t, s]) => (
              <label key={v} className={`cursor-pointer rounded-2xl border-2 p-4 ${method === v ? "border-ink" : "border-line"}`}>
                <input type="radio" name="deliveryMethod" value={v} checked={method === v} onChange={() => setMethod(v)} className="sr-only" />
                <span className="block font-semibold">{t}</span>
                <span className="text-sm text-muted">{s}</span>
              </label>
            ))}
          </div>
          {method === "LIVRAISON" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="city">Ville</label>
                  <select id="city" name="city" value={city} onChange={(e) => setCity(e.target.value)} className="field">
                    {Object.entries(zones).map(([z, p]) => <option key={z} value={z}>{z} — {formatPrice(p)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="commune">Commune / quartier</label>
                  <input id="commune" name="commune" required placeholder="Cocody, Yopougon…" className="field" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="address">Adresse et repères</label>
                <textarea id="address" name="address" rows={2} required placeholder="Rue, immeuble, repère proche…" className="field" />
              </div>
            </div>
          ) : (
            <div>
              <label className="label" htmlFor="storeId">Boutique</label>
              <select id="storeId" name="storeId" required className="field">
                {stores.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.area}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="label" htmlFor="note">Note pour la commande (facultatif)</label>
            <textarea id="note" name="note" rows={2} className="field" />
          </div>
        </section>
      </div>

      <aside className="rounded-3xl bg-card p-6 self-start lg:sticky lg:top-32">
        <h2 className="font-bold text-lg">Votre commande</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.variantId} className="flex justify-between gap-3">
              <span>{i.quantity} × {i.name} <span className="text-muted">({i.size})</span></span>
              <span className="shrink-0">{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 pt-4 border-t border-line space-y-2">
          <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>{method === "RETRAIT" ? "Retrait en boutique" : "Livraison"}</dt><dd>{method === "RETRAIT" ? "Gratuit" : formatPrice(fee)}</dd></div>
          <div className="flex justify-between text-xl font-bold pt-2"><dt>Total</dt><dd>{formatPrice(subtotal + fee)}</dd></div>
        </dl>
        {error && <p role="alert" className="mt-4 rounded-xl bg-white border-2 border-danger p-3 text-sm text-danger font-semibold">{error}</p>}
        <button className="btn btn-primary w-full mt-6" disabled={pending}>
          {pending ? "Redirection vers le paiement…" : `Payer ${formatPrice(subtotal + fee)}`}
        </button>
        <p className="mt-3 text-xs text-muted">Vous serez redirigé vers CinetPay pour payer avec Orange Money, MTN MoMo, Moov Money ou Wave.</p>
        <p className="mt-2 text-xs text-muted">
          En payant, vous acceptez les <Link href="/conditions" className="underline underline-offset-2">conditions de vente</Link>.
          Vos coordonnées servent uniquement à traiter et livrer la commande (<Link href="/confidentialite" className="underline underline-offset-2">confidentialité</Link>).
        </p>
      </aside>
    </form>
  );
}
