/** Frais de livraison en FCFA. Ajustez librement. La livraison est toujours payante ; seul le retrait en boutique est gratuit. */

export const SHIPPING_ZONES: Record<string, number> = {
  "Abidjan": 1500,
  "Bingerville": 2000,
  "Grand-Bassam": 2500,
  "Anyama": 2500,
  "Intérieur du pays": 4000,
};

export function shippingFee(city: string | null | undefined, subtotal: number, method: "LIVRAISON" | "RETRAIT") {
  if (method === "RETRAIT") return 0;
  void subtotal;
  return SHIPPING_ZONES[city ?? ""] ?? SHIPPING_ZONES["Intérieur du pays"];
}
