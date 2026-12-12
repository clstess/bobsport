const fcfa = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** 25000 → "25 000 FCFA" */
export function formatPrice(amount: number) {
  return `${fcfa.format(amount).replace(/ /g, " ")} FCFA`;
}

export function formatDate(d: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "En attente de paiement",
  PAID: "Payée",
  PROCESSING: "En préparation",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
};

export const GENDER_LABEL: Record<string, string> = {
  HOMME: "Homme",
  FEMME: "Femme",
  UNISEXE: "Unisexe",
  ENFANT: "Enfant",
};
