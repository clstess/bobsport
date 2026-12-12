import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin BOBSPORT" }, robots: { index: false } };

// adminOnly : invisible (et inaccessible) pour le personnel
const NAV: [string, string, boolean?][] = [
  ["/admin", "Tableau de bord", true],
  ["/admin/commandes", "Commandes"],
  ["/admin/produits", "Produits"],
  ["/admin/photos", "Photos & tailles"],
  ["/admin/pubs", "Pubs & bannières"],
  ["/admin/categories", "Catégories"],
  ["/admin/boutiques", "Boutiques"],
  ["/admin/clients", "Clients"],
  ["/admin/personnel", "Personnel", true],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const isAdmin = user.role === "ADMIN";
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="bg-ink text-white p-5 lg:min-h-dvh flex lg:flex-col gap-6 items-center lg:items-stretch overflow-x-auto">
        <Logo size={56} className="ring-1 ring-white/25" />
        <nav className="flex lg:flex-col gap-1">
          {NAV.filter(([, , adminOnly]) => isAdmin || !adminOnly).map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 font-semibold hover:bg-white/10 whitespace-nowrap">{label}</Link>
          ))}
        </nav>
        <div className="lg:mt-auto text-sm text-white/60 whitespace-nowrap">
          <p className="font-semibold text-white">{isAdmin ? "Administrateur" : "Personnel"}</p>
          <p>{user.email}</p>
          <Link href="/" className="underline">Voir le site</Link>
        </div>
      </aside>
      <main className="p-6 lg:p-10 bg-[#f7f7f5] min-w-0">{children}</main>
    </div>
  );
}
