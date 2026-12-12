export function RetryPayment({ url }: { url: string }) {
  return <a href={url} className="btn btn-primary mt-6">Reprendre le paiement</a>;
}
