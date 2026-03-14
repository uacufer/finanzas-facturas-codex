export const euroFormatter = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

export function centsToEuro(cents: number) {
  return euroFormatter.format(cents / 100);
}

export function euroToCents(rawValue: string) {
  const normalized = rawValue.replace(",", ".").replace(/[^\d.]/g, "");
  return Math.round(Number(normalized || 0) * 100);
}

export function toIsoDate(value: Date) {
  return value.toISOString().split("T")[0];
}
