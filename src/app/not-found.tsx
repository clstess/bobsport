import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-24">
      <p className="display text-[30vw] md:text-[16rem]">404</p>
      <h1 className="text-2xl font-bold">Cette page n&apos;existe pas ou a été déplacée.</h1>
      <Link href="/boutique" className="btn btn-primary mt-8">Retour à la boutique</Link>
    </main>
  );
}
