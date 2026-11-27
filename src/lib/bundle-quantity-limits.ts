export type QuantityLimits = { min: number; max: number };

export function parseOptionalLimit(value: string): number | null {
  if (!value.trim()) return null;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > 2147483647) {
    throw new Error('Limits must be whole numbers greater than zero.');
  }
  return number;
}

export function resolveBundleLimits(
  item: { min_quantity?: number | null; max_quantity?: number | null },
  service: { min_quantity?: number | null; max_quantity?: number | null } | null,
): QuantityLimits {
  return {
    min: item.min_quantity ?? service?.min_quantity ?? 1,
    max: item.max_quantity ?? service?.max_quantity ?? 1000000,
  };
}

export function validateBundleLimits(limits: QuantityLimits): void {
  if (limits.min > limits.max) throw new Error('Minimum cannot exceed maximum.');
}

export function quantityLimitError(quantity: number, limits: QuantityLimits): string | null {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return 'Quantity must be a positive whole number.';
  if (quantity < limits.min) return `Minimum quantity is ${limits.min.toLocaleString('en-US')}.`;
  if (quantity > limits.max) return `Maximum quantity is ${limits.max.toLocaleString('en-US')}.`;
  return null;
}