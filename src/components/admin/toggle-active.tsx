"use client";
import { useTransition } from "react";
import { toggleProduct } from "@/app/actions/admin";

export function ToggleActive({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button role="switch" aria-checked={active} disabled={pending} onClick={() => start(() => toggleProduct(id, !active))}
      className={`relative h-6 w-11 rounded-full transition-colors ${active ? "bg-ok" : "bg-line"}`} aria-label={active ? "Retirer du site" : "Mettre en ligne"}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${active ? "left-5.5" : "left-0.5"}`} />
    </button>
  );
}
