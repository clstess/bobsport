import Link from "next/link";
import { Logo } from "@/components/logo";

/** Connexion et inscription : page seule, sans en-tête, bannières, annonces ni pied de page. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <div className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-6">
        <Logo size={64} />
        <Link href="/" className="text-sm font-semibold underline-offset-4 hover:underline">← Retour à la boutique</Link>
      </div>
      <main id="contenu" className="flex-1 pb-16">{children}</main>
    </div>
  );
}
