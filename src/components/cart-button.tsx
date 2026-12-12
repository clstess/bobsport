"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart, cartCount } from "@/store/cart";

export function CartButton() {
  const items = useCart((s) => s.items);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? cartCount(items) : 0;

  return (
    <Link href="/panier" className="relative inline-flex items-center gap-2 font-semibold" aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
      <span className="sr-only">Panier</span>
      {count > 0 && (
        <span className="absolute -top-2 left-4 min-w-5 h-5 px-1 rounded-full bg-cobalt text-white text-xs grid place-items-center">
          {count}
        </span>
      )}
    </Link>
  );
}
