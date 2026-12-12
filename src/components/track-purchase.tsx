"use client";
import { useEffect } from "react";

/** Envoie l'achat aux statistiques une seule fois par commande (page de confirmation). */
export function TrackPurchase({ number, total, items }: { number: string; total: number; items: { name: string; quantity: number; price: number }[] }) {
  useEffect(() => {
    const w = window as unknown as { gtag?: (...a: unknown[]) => void };
    const key = `bobsport-achat-${number}`;
    try { if (localStorage.getItem(key)) return; } catch {}
    const send = () => {
      if (!w.gtag) return false;
      w.gtag("event", "purchase", { transaction_id: number, value: total, currency: "XOF", items: items.map((i) => ({ item_name: i.name, quantity: i.quantity, price: i.price })) });
      try { localStorage.setItem(key, "1"); } catch {}
      return true;
    };
    if (!send()) { const t = setTimeout(send, 2500); return () => clearTimeout(t); }
  }, [number, total, items]);
  return null;
}
