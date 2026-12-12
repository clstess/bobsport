"use client";
import Image from "next/image";
import { useActionState, useState } from "react";
import { saveProduct } from "@/app/actions/admin";
import { ScaleControl } from "./scale-control";
import { uploadImage } from "@/lib/upload-client";
import { ColorProposals } from "./color-proposals";
import { readColorHexes } from "@/lib/colors";

type Variant = { id?: string; size: string; color: string; sku?: string; stock: number };
type Product = {
  id?: string; name: string; slug: string; description: string; brand: string | null; material?: string | null; fit?: string | null; price: number; compareAtPrice: number | null;
  gender: string; categoryId: string; featured: boolean; active: boolean; images: string[]; variants: Variant[]; displayScale?: number; colorHexes?: unknown; recolorPrecision?: number;
};

const EMPTY: Product = { name: "", slug: "", description: "", brand: "", price: 0, compareAtPrice: null, gender: "UNISEXE", categoryId: "", featured: false, active: true, images: [], variants: [{ size: "M", color: "Noir", stock: 10 }] };

export function ProductForm({ product = EMPTY, categories }: { product?: Product; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const [images, setImages] = useState<string[]>(product.images);
  const [variants, setVariants] = useState<Variant[]>(product.variants);
  const [newUrl, setNewUrl] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [scale, setScale] = useState(product.displayScale ?? 100);
  const [adding, setAdding] = useState(false);
  const [colorHexes, setColorHexes] = useState<Record<string, string>>(() => readColorHexes(product.colorHexes));
  const [precision, setPrecision] = useState(product.recolorPrecision ?? 60);

  // Une couleur proposée ajoute une ligne par taille existante (stock à remplir) ; la retirer enlève ses lignes.
  function addColorRows(name: string) {
    setVariants((vs) => {
      const sizes = [...new Set(vs.map((v) => v.size).filter(Boolean))];
      const rows = (sizes.length ? sizes : [""]).filter((size) => !vs.some((v) => v.size === size && v.color === name)).map((size) => ({ size, color: name, stock: 0 }));
      return [...vs, ...rows];
    });
  }
  const removeColorRows = (name: string) => setVariants((vs) => vs.filter((v) => v.color !== name));

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); setUploadError(null);
    for (const file of Array.from(files)) {
      try { const url = await uploadImage(file); setImages((imgs) => [...imgs, url]); }
      catch (e) { setUploadError(e instanceof Error ? e.message : "Envoi impossible"); break; }
    }
    setUploading(false);
  }
  // Une image collée par adresse est importée dans Cloudinary (fond retiré, HD) ; sans Cloudinary, elle est ajoutée telle quelle.
  async function addUrl() {
    const url = newUrl.trim();
    if (!url) return;
    setAdding(true); setUploadError(null);
    const body = new FormData(); body.append("url", url);
    const res = await fetch("/api/upload", { method: "POST", body });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setImages((im) => [...im, json.url]);
    else if (res.status === 400 && json.code === "NO_CLOUDINARY") setImages((im) => [...im, url]);
    else { setUploadError(json.error ?? "Import impossible"); setAdding(false); return; }
    setNewUrl(""); setAdding(false);
  }
  const setV = (i: number, patch: Partial<Variant>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      {product.id && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="displayScale" value={scale} />
      <input type="hidden" name="colorHexes" value={JSON.stringify(colorHexes)} />
      <input type="hidden" name="recolorPrecision" value={precision} />
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />

      <div className="space-y-6">
        <section className="rounded-2xl bg-white border border-line p-6 space-y-4">
          <div><label className="label" htmlFor="name">Nom</label><input id="name" name="name" required defaultValue={product.name} className="field" /></div>
          <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" rows={5} required defaultValue={product.description} className="field" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="brand">Marque (facultatif)</label><input id="brand" name="brand" defaultValue={product.brand ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="material">Matière</label><input id="material" name="material" defaultValue={product.material ?? ""} placeholder="Coton épais 220 g" className="field" /></div>
            <div><label className="label" htmlFor="fit">Taille / coupe</label><input id="fit" name="fit" defaultValue={product.fit ?? ""} placeholder="Coupe droite, du S au XXL" className="field" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="slug">Adresse de la page</label><input id="slug" name="slug" defaultValue={product.slug} placeholder="générée depuis le nom" className="field" /></div>
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-line p-6 space-y-4">
          <h2 className="font-bold">Images</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {images.map((src, i) => (
              <div key={src + i} className="relative aspect-square rounded-xl overflow-hidden bg-concrete group">
                <Image src={src} alt="" fill sizes="120px" className="object-cover" />
                {/res\.cloudinary\.com/.test(src) && (
                  <span className="absolute left-1 top-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white"
                    title={src.includes("e_upscale") ? "Photo agrandie par IA, nettoyée, servie jusqu'en 4K" : "Photo nettoyée, servie jusqu'en 4K"}>
                    {src.includes("e_upscale") ? "HD IA" : "HD"}
                  </span>
                )}
                <div className="absolute inset-x-1 bottom-1 flex gap-1">
                  {i > 0 && <button type="button" onClick={() => setImages((im) => [im[i], ...im.filter((_, j) => j !== i)])} className="flex-1 rounded bg-white/90 text-xs py-1">Principale</button>}
                  <button type="button" onClick={() => setImages((im) => im.filter((_, j) => j !== i))} className="rounded bg-white/90 text-xs px-2 py-1 text-danger" aria-label="Supprimer l'image">✕</button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="btn btn-dark h-10! cursor-pointer">
              {uploading ? "Envoi…" : "Téléverser des photos"}
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
            </label>
            <div className="flex gap-2 flex-1 min-w-64">
              <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="ou collez l'URL d'une image" className="field h-10!" aria-label="URL d'image" />
              <button type="button" className="btn btn-ghost h-10!" disabled={adding} onClick={addUrl}>{adding ? "Import…" : "Ajouter"}</button>
            </div>
          </div>
          {uploadError && <p className="text-danger text-sm">{uploadError}</p>}
          <p className="text-sm text-muted">
            Les photos téléversées ont leur fond retiré par IA, sont nettoyées (couleurs, contraste, netteté) et servies jusqu&apos;en 4K.
            Une petite photo (moins de 2000 × 2000 px) est en plus agrandie par IA. Pour le meilleur rendu : fond uni clair,
            article centré, 10 Mo maximum. L&apos;envoi peut prendre quelques secondes.
          </p>
        </section>

        <section className="rounded-2xl bg-white border border-line p-6 space-y-4">
          <div>
            <h2 className="font-bold">Taille d&apos;affichage</h2>
            <p className="text-sm text-muted">Agrandissez un petit article (bague, casquette) ou réduisez un article trop imposant. S&apos;applique aux vignettes et à la page produit.</p>
          </div>
          <ScaleControl image={images[0]} name={product.name || "cet article"} value={scale} onChange={setScale} />
        </section>

        <ColorProposals image={images[0]} colors={colorHexes} precision={precision}
          onChange={setColorHexes} onPrecision={setPrecision} onAdd={addColorRows} onRemove={removeColorRows} />

        <section className="rounded-2xl bg-white border border-line p-6 space-y-4">
          <h2 className="font-bold">Tailles, couleurs et stock</h2>
          {Object.keys(colorHexes).length > 0 && (
            <p className="text-sm text-muted">Les couleurs proposées ajoutent leurs lignes avec un stock à 0 : indiquez le stock réel de chaque taille.</p>
          )}
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_1fr_90px_36px] gap-2 text-sm text-muted"><span>Taille</span><span>Couleur</span><span>Stock</span><span /></div>
            {variants.map((v, i) => (
              <div key={v.id ?? `new-${i}`} className="grid grid-cols-[1fr_1fr_90px_36px] gap-2">
                <input value={v.size} onChange={(e) => setV(i, { size: e.target.value })} className="field h-10!" aria-label="Taille" required />
                <input value={v.color} onChange={(e) => setV(i, { color: e.target.value })} className="field h-10!" aria-label="Couleur" required />
                <input type="number" min={0} value={v.stock} onChange={(e) => setV(i, { stock: Number(e.target.value) })} className="field h-10!" aria-label="Stock" />
                <button type="button" onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} className="text-danger" aria-label="Supprimer la variante">✕</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setVariants((vs) => [...vs, { size: "", color: vs.at(-1)?.color ?? "", stock: 0 }])} className="btn btn-ghost h-10!">Ajouter une variante</button>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-2xl bg-white border border-line p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="price">Prix (FCFA)</label><input id="price" name="price" type="number" min={0} step={50} required defaultValue={product.price || ""} className="field" /></div>
            <div><label className="label" htmlFor="compareAtPrice">Prix barré</label><input id="compareAtPrice" name="compareAtPrice" type="number" min={0} step={50} defaultValue={product.compareAtPrice ?? ""} className="field" /></div>
          </div>
          <div>
            <label className="label" htmlFor="categoryId">Catégorie</label>
            <select id="categoryId" name="categoryId" required defaultValue={product.categoryId} className="field">
              <option value="">Choisir…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="gender">Pour</label>
            <select id="gender" name="gender" defaultValue={product.gender} className="field">
              <option value="UNISEXE">Unisexe</option><option value="HOMME">Homme</option>
            </select>
          </div>
          <label className="flex items-center gap-3"><input type="checkbox" name="active" defaultChecked={product.active} className="h-5 w-5" /> En ligne sur le site</label>
          <label className="flex items-center gap-3"><input type="checkbox" name="featured" defaultChecked={product.featured} className="h-5 w-5" /> Mettre en avant sur l&apos;accueil</label>
        </section>
        {state?.error && <p role="alert" className="rounded-xl border-2 border-danger bg-white p-3 text-danger font-semibold text-sm">{state.error}</p>}
        <button className="btn btn-primary w-full" disabled={pending || uploading}>{pending ? "Enregistrement…" : "Enregistrer le produit"}</button>
      </div>
    </form>
  );
}
