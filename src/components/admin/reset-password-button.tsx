"use client";
import { useState } from "react";
import { resetCustomerPassword } from "@/app/actions/admin";

/** Mot de passe oublié : génère un mot de passe provisoire que l'admin transmet au client. */
export function ResetPasswordButton({ userId, name }: { userId: string; name: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ password?: string; error?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (result?.password) {
    return (
      <div className="text-xs space-y-1">
        <p>Nouveau mot de passe :</p>
        <p className="flex items-center gap-2">
          <code className="rounded bg-concrete px-2 py-1 text-sm font-bold select-all">{result.password}</code>
          <button type="button" className="underline" onClick={() => { navigator.clipboard?.writeText(result.password!); setCopied(true); }}>{copied ? "Copié" : "Copier"}</button>
        </p>
        <p className="text-muted max-w-56">Transmettez-le au client. Il pourra le changer dans Paramètres.</p>
      </div>
    );
  }
  return (
    <div className="text-xs">
      <button
        type="button"
        disabled={busy}
        className="rounded-full border border-line px-3 py-1.5 font-semibold hover:border-ink"
        onClick={async () => {
          if (!confirm(`Créer un nouveau mot de passe pour ${name} ? L'ancien ne fonctionnera plus.`)) return;
          setBusy(true); setResult(await resetCustomerPassword(userId)); setBusy(false);
        }}
      >
        {busy ? "Un instant…" : "Nouveau mot de passe"}
      </button>
      {result?.error && <p className="mt-1 text-danger">{result.error}</p>}
    </div>
  );
}
