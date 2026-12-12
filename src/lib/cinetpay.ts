/**
 * Intégration CinetPay (Mobile Money : Orange Money, MTN MoMo, Moov Money, Wave).
 * Doc : https://docs.cinetpay.com/api/1.0-fr/checkout/initialisation
 *
 * Si CINETPAY_API_KEY / CINETPAY_SITE_ID sont vides, le site passe en
 * « mode simulation » : le paiement est confirmé sans appel externe,
 * pratique en développement.
 */
import crypto from "node:crypto";

const API = "https://api-checkout.cinetpay.com/v2";

export const isSimulation = () => !process.env.CINETPAY_API_KEY || !process.env.CINETPAY_SITE_ID;

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export type InitPaymentInput = {
  transactionId: string;
  amount: number;
  description: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderNumber: string;
};

export async function initPayment(input: InitPaymentInput): Promise<{ paymentUrl: string }> {
  if (isSimulation()) {
    return { paymentUrl: `${siteUrl()}/api/paiement/simulation?transaction_id=${input.transactionId}` };
  }

  const [firstName, ...rest] = input.customerName.trim().split(/\s+/);
  const res = await fetch(`${API}/payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: process.env.CINETPAY_API_KEY,
      site_id: process.env.CINETPAY_SITE_ID,
      transaction_id: input.transactionId,
      // CinetPay exige un montant multiple de 5
      amount: Math.ceil(input.amount / 5) * 5,
      currency: "XOF",
      description: input.description.replace(/[^\w\s-]/g, "").slice(0, 100),
      notify_url: `${siteUrl()}/api/paiement/notify`,
      return_url: `${siteUrl()}/api/paiement/retour?order=${input.orderNumber}`,
      channels: "MOBILE_MONEY",
      lang: "fr",
      customer_name: rest.join(" ") || firstName,
      customer_surname: firstName,
      customer_email: input.customerEmail,
      customer_phone_number: input.customerPhone,
      metadata: input.orderNumber,
    }),
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.code !== "201" || !json?.data?.payment_url) {
    console.error("[CinetPay] init error", json);
    throw new Error(json?.description || json?.message || "Impossible d'initialiser le paiement CinetPay");
  }
  return { paymentUrl: json.data.payment_url as string };
}

export type CheckResult = {
  status: "ACCEPTED" | "REFUSED" | "PENDING";
  method?: string;
  amount?: number;
  raw: unknown;
};

/** Vérifie auprès de CinetPay le statut réel d'une transaction (source de vérité). */
export async function checkPayment(transactionId: string): Promise<CheckResult> {
  if (isSimulation()) return { status: "ACCEPTED", method: "SIMULATION", raw: { simulation: true } };

  const res = await fetch(`${API}/payment/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: process.env.CINETPAY_API_KEY,
      site_id: process.env.CINETPAY_SITE_ID,
      transaction_id: transactionId,
    }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  const s = json?.data?.status as string | undefined;
  const status = s === "ACCEPTED" ? "ACCEPTED" : s === "REFUSED" ? "REFUSED" : "PENDING";
  return { status, method: json?.data?.payment_method, amount: Number(json?.data?.amount) || undefined, raw: json };
}

/**
 * Vérifie l'en-tête x-token envoyé par CinetPay sur la notification (HMAC SHA256).
 * Retourne true si aucune clé secrète n'est configurée (la vérification via /check reste faite).
 */
export function verifyNotificationToken(form: Record<string, string>, token: string | null) {
  const secret = process.env.CINETPAY_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const fields = [
    "cpm_site_id", "cpm_trans_id", "cpm_trans_date", "cpm_amount", "cpm_currency", "signature",
    "payment_method", "cel_phone_num", "cpm_phone_prefixe", "cpm_language", "cpm_version",
    "cpm_payment_config", "cpm_page_action", "cpm_custom", "cpm_designation", "cpm_error_message",
  ];
  const data = fields.map((f) => form[f] ?? "").join("");
  const expected = crypto.createHmac("sha256", secret).update(data).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  } catch {
    return false;
  }
}
