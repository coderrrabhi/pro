// Selling price = provider rate × (1 + markup% / 100)
export function sellingRate(providerRate: number, markupPercent: number): number {
  const r = Number(providerRate) || 0;
  const m = Number(markupPercent) || 0;
  return Number((r * (1 + m / 100)).toFixed(5));
}
