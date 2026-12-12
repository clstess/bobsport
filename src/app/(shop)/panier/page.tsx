import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Panier" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10">
      <h1 className="display text-5xl sm:text-7xl md:text-9xl">Panier</h1>
      <CartView />
    </div>
  );
}
