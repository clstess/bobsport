import { formatPrice } from "@/lib/format";

export function Price({ price, compareAt, className = "" }: { price: number; compareAt?: number | null; className?: string }) {
  const onSale = compareAt && compareAt > price;
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      <span className="font-bold">{formatPrice(price)}</span>
      {onSale && (
        <>
          <s className="text-muted text-sm">{formatPrice(compareAt)}</s>
          <span className="sr-only">au lieu de {formatPrice(compareAt)}</span>
        </>
      )}
    </span>
  );
}
