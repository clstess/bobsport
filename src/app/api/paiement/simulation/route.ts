import { NextResponse } from "next/server";
import { isSimulation, siteUrl } from "@/lib/cinetpay";

/** Remplace la page CinetPay en développement (aucune clé configurée). */
export function GET(req: Request) {
  if (!isSimulation()) return NextResponse.json({ error: "Indisponible en production" }, { status: 404 });
  const transactionId = new URL(req.url).searchParams.get("transaction_id") ?? "";
  return NextResponse.redirect(`${siteUrl()}/api/paiement/retour?transaction_id=${encodeURIComponent(transactionId)}`, 303);
}
