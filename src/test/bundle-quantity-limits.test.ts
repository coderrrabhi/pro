import { describe, it, expect } from 'vitest';
import { parseOptionalLimit, resolveBundleLimits, validateBundleLimits, quantityLimitError } from '../lib/bundle-quantity-limits';

describe('bundle service quantity limits', () => {
  it('uses provider defaults when optional fields are blank', () => {
    expect(parseOptionalLimit('')).toBeNull();
    expect(resolveBundleLimits({ min_quantity: null, max_quantity: null }, { min_quantity: 10, max_quantity: 5000 })).toEqual({ min: 10, max: 5000 });
  });
  it('uses explicit bundle limits independently', () => {
    expect(resolveBundleLimits({ min_quantity: 20 }, { min_quantity: 10, max_quantity: 5000 })).toEqual({ min: 20, max: 5000 });
    expect(resolveBundleLimits({ max_quantity: 1000 }, { min_quantity: 10, max_quantity: 5000 })).toEqual({ min: 10, max: 1000 });
  });
  it('rejects inverted limits', () => {
    expect(() => validateBundleLimits({ min: 100, max: 50 })).toThrow();
  });
  it('rejects zero, negative and fractional optional limits', () => {
    for (const value of ['0', '-1', '1.5', 'abc']) expect(() => parseOptionalLimit(value)).toThrow();
  });
  it('accepts inclusive endpoints and rejects quantities outside the saved range', () => {
    const limits = { min: 10, max: 60 };
    expect(quantityLimitError(9, limits)).not.toBeNull();
    expect(quantityLimitError(10, limits)).toBeNull();
    expect(quantityLimitError(60, limits)).toBeNull();
    expect(quantityLimitError(61, limits)).not.toBeNull();
  });
});