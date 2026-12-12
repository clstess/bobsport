"use client";
import { useActionState } from "react";
import { saveCategory } from "@/app/actions/admin";
import { ImageField } from "./image-field";

type C = { id: string; name: string; description: string | null; image?: string | null; position: number };

export function CategoryForm({ category }: { category?: C }) {
  const [state, action, pending] = useActionState(saveCategory, null);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-[1fr_2fr_80px_auto] items-start">
      {category && <input type="hidden" name="id" value={category.id} />}
      <input name="name" defaultValue={category?.name} required placeholder="Nom" className="field h-10!" aria-label="Nom" />
      <input name="description" defaultValue={category?.description ?? ""} placeholder="Description courte" className="field h-10!" aria-label="Description" />
      <div className="sm:col-span-4 sm:order-last">
        <ImageField name="image" defaultValue={category?.image ?? ""} label="Photo de la famille (facultatif)"
          hint="Affichée dans « Les familles » sur l'accueil. Glissez une photo ici ou choisissez-la ; pensez à « Enregistrer » ensuite." />
      </div>
      <input name="position" type="number" defaultValue={category?.position ?? 0} className="field h-10!" aria-label="Ordre d'affichage" />
      <button className="btn btn-dark h-10!" disabled={pending}>{category ? "Enregistrer" : "Créer"}</button>
      {state?.error && <p className="text-danger text-sm sm:col-span-4">{state.error}</p>}
      {state?.ok && <p className="text-ok text-sm sm:col-span-4">Enregistré.</p>}
    </form>
  );
}
