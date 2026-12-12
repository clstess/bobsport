import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { checkPayment } from "./cinetpay";

export function generateOrderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `BS-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * Synchronise une transaction avec CinetPay, puis met à jour la commande.
 * Idempotent : peut être appelé par le webhook ET par la page de retour.
 */
export async function syncPayment(transactionId: string) {
  const payment = await prisma.payment.findUnique({ where: { transactionId }, include: { order: { include: { items: true } } } });
  if (!payment) return null;
  if (payment.status === "ACCEPTED") return payment.order;

  const result = await checkPayment(transactionId);

  if (result.status === "ACCEPTED") {
    if (result.amount && result.amount < payment.amount) {
      console.error(`[paiement] montant incohérent pour ${transactionId}`);
      return payment.order;
    }
    const paid = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "ACCEPTED", method: result.method, raw: result.raw as Prisma.InputJsonValue },
      });
      const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId } });
      if (!order.stockDeducted) {
        for (const item of payment.order.items) {
          await tx.variant.update({ where: { id: item.variantId }, data: { stock: { decrement: item.quantity } } });
        }
      }
      return tx.order.update({ where: { id: order.id }, data: { status: "PAID", stockDeducted: true } });
    });
    // Hors transaction : un e-mail lent ou en échec ne doit pas annuler le paiement.
    return paid;
  }

  if (result.status === "REFUSED") {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: "REFUSED", raw: result.raw as Prisma.InputJsonValue } });
  }
  return payment.order;
}
