"use client";
import { useActionState, useState } from "react";
import { submitReview } from "@/app/actions/reviews";

export function ReviewForm({ productId, slug }: { productId: string; slug: string }) {
  const [rating, setRating] = useState(5);
  const [state, action, pending] = useActionState(submitReview, null);
  return (
    <form action={action} className="mt-6 space-y-4 max-w-md">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={rating} />
      <fieldset>
        <legend className="label">Votre note</legend>
        <div className="flex gap-1 text-3xl">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} sur 5`} aria-pressed={n === rating}
              className={n <= rating ? "text-ink" : "text-line"}>★</button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="comment" className="label">Votre avis</label>
        <textarea id="comment" name="comment" rows={4} required minLength={5} className="field" />
      </div>
      {state?.error && <p className="text-danger text-sm">{state.error}</p>}
      <button className="btn btn-dark" disabled={pending}>{pending ? "Publication…" : "Publier mon avis"}</button>
    </form>
  );
}
