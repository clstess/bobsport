"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addStaff, removeStaff, resetStaffPassword } from "@/app/actions/admin";

type Member = { id: string; name: string; email: string; phone: string | null; role: string; since: string };

function Password({ value, who }: { value: string; who: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="rounded-xl border-2 border-ok bg-ok/10 p-4 text-sm">
      <p className="font-semibold">Mot de passe provisoire de {who} :</p>
      <p className="mt-2 flex items-center gap-3">
        <code className="rounded bg-white px-3 py-1.5 text-base font-bold select-all">{value}</code>
        <button type="button" className="underline" onClick={() => { navigator.clipboard?.writeText(value); setCopied(true); }}>{copied ? "Copié" : "Copier"}</button>
      </p>
      <p className="mt-2 text-muted">Il ne sera plus affiché : transmettez-le maintenant. La personne pourra le changer dans Paramètres.</p>
    </div>
  );
}

export function StaffManager({ team, meId }: { team: Member[]; meId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<React.ReactNode>(null);
  const [rowPwd, setRowPwd] = useState<{ id: string; value: string } | null>(null);

  const submit = (form: HTMLFormElement) => {
    const data = Object.fromEntries(new FormData(form));
    setError(null); setNotice(null);
    start(async () => {
      const r = await addStaff(data);
      if (r.error) return setError(r.error);
      const who = `${data.firstName} ${data.lastName}`;
      setNotice(r.promoted
        ? <p role="status" className="rounded-xl border-2 border-ok bg-ok/10 p-4 text-sm font-semibold">Ce client avait déjà un compte : il fait maintenant partie du personnel et se connecte avec son mot de passe habituel.</p>
        : <Password value={r.password!} who={who} />);
      form.reset();
      router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-white border border-line p-6">
        <h2 className="font-bold text-lg">Ajouter un membre</h2>
        <p className="text-sm text-muted mt-1">Si l&apos;e-mail a déjà un compte client, ce compte reçoit l&apos;accès. Sinon un compte est créé avec un mot de passe provisoire.</p>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(e.currentTarget); }}>
          <div><label className="label" htmlFor="s-first">Prénom</label><input id="s-first" name="firstName" required className="field" /></div>
          <div><label className="label" htmlFor="s-last">Nom</label><input id="s-last" name="lastName" required className="field" /></div>
          <div><label className="label" htmlFor="s-email">E-mail</label><input id="s-email" name="email" type="email" required className="field" /></div>
          <div><label className="label" htmlFor="s-phone">Téléphone (facultatif)</label><input id="s-phone" name="phone" type="tel" className="field" /></div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            <button className="btn btn-dark" disabled={pending}>{pending ? "Un instant…" : "Ajouter au personnel"}</button>
            {error && <p role="alert" className="text-danger font-semibold text-sm">{error}</p>}
          </div>
        </form>
        {notice && <div className="mt-5">{notice}</div>}
      </section>

      <section className="rounded-2xl bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="p-3">Nom</th><th className="p-3">Contact</th><th className="p-3">Rôle</th><th className="p-3">Depuis</th><th className="p-3"></th></tr></thead>
          <tbody className="divide-y divide-line">
            {team.map((m) => (
              <tr key={m.id} className="align-top">
                <td className="p-3 font-semibold">{m.name}{m.id === meId && <span className="ml-2 text-muted font-normal">(vous)</span>}</td>
                <td className="p-3">{m.email}<div className="text-muted">{m.phone}</div></td>
                <td className="p-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${m.role === "ADMIN" ? "bg-ink text-white" : "bg-sun"}`}>{m.role === "ADMIN" ? "Administrateur" : "Personnel"}</span>
                </td>
                <td className="p-3">{m.since}</td>
                <td className="p-3">
                  {m.role === "STAFF" && (
                    <div className="flex flex-wrap justify-end gap-2">
                      <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-ink"
                        onClick={() => { if (!confirm(`Créer un nouveau mot de passe pour ${m.name} ?`)) return; start(async () => { const r = await resetStaffPassword(m.id); if (r.password) setRowPwd({ id: m.id, value: r.password }); else setError(r.error ?? null); }); }}>
                        Nouveau mot de passe
                      </button>
                      <button type="button" disabled={pending} className="rounded-full border border-danger px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger hover:text-white"
                        onClick={() => { if (!confirm(`Retirer l'accès de ${m.name} ? Son compte redevient un compte client.`)) return; start(async () => { const r = await removeStaff(m.id); if (r.error) setError(r.error); router.refresh(); }); }}>
                        Retirer l&apos;accès
                      </button>
                    </div>
                  )}
                  {rowPwd?.id === m.id && <div className="mt-3"><Password value={rowPwd.value} who={m.name} /></div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
