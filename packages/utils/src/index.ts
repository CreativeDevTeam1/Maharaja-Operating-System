export function formatCurrency(value: number, currency = "EGP") {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency
  }).format(value);
}
