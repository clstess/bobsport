import { NextResponse } from "next/server";
import { syncPayment } from "@/lib/orders";
import { verifyNotificationToken } from "@/lib/cinetpay";

/** Webhook CinetPay (notify_url). CinetPay envoie un POST application/x-www-form-urlencoded. */
export async function POST(req: Request) {
  const form = Object.fromEntries((await req.formData()).entries()) as Record<string, string>;
  const transactionId = form.cpm_trans_id;
  if (!transactionId) return NextResponse.json({ error: "cpm_trans_id manquant" }, { status: 400 });

  if (!verifyNotificationToken(form, req.headers.get("x-token"))) {
    console.warn("[CinetPay] x-token invalide pour", transactionId);
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  // On ne fait jamais confiance au contenu de la notification :
  // le statut est revérifié auprès de l'API CinetPay.
  await syncPayment(transactionId);
  return NextResponse.json({ ok: true });
}

/** CinetPay teste l'URL avec un GET lors de la configuration. */
export function GET() {
  return NextResponse.json({ ok: true });
}
