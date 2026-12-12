import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Inscription" };

export default async function Page({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, auth()]);
  if (session?.user) redirect(callbackUrl?.startsWith("/") ? callbackUrl : "/compte");
  return (
    <div className="mx-auto max-w-md px-4 pt-10">
      <h1 className="display text-5xl sm:text-7xl">Créer un compte</h1>
      <AuthForm mode="register" callbackUrl={callbackUrl} />
    </div>
  );
}
