import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncPayment } from "@/lib/orders";
import { siteUrl } from "@/lib/cinetpay";

/** return_url CinetPay : le client revient ici après le paiement (POST ou GET). */
async function handle(req: Request) {
  const url = new URL(req.url);
  let transactionId = url.searchParams.get("transaction_id");
  if (!transactionId && req.method === "POST") {
    const form = await req.formData().catch(() => null);
    transactionId = (form?.get("transaction_id") as string) ?? null;
  }
  const orderNumber = url.searchParams.get("order");

  const payment = transactionId
    ? await prisma.payment.findUnique({ where: { transactionId }, include: { order: true } })
    : orderNumber
      ? await prisma.payment.findFirst({ where: { order: { number: orderNumber } }, include: { order: true } })
      : null;

  if (!payment) return NextResponse.redirect(`${siteUrl()}/`, 303);
  await syncPayment(payment.transactionId);
  return NextResponse.redirect(`${siteUrl()}/commande/${payment.order.number}?t=${payment.transactionId}`, 303);
}

export const GET = handle;
export const POST = handle;
