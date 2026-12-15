import { isInventoryQuantitySufficient } from './recipe-inventory-check';

describe('inventory quantity comparison', () => {
  it('accepts floating-point residue within the gateway tolerance', () => {
    expect(isInventoryQuantitySufficient(0.2, 0.19999999999999998)).toBe(true);
  });

  it('rejects a shortage larger than the gateway tolerance', () => {
    expect(isInventoryQuantitySufficient(0.2, 0.199999999)).toBe(false);
  });

  it('rejects invalid quantities', () => {
    expect(isInventoryQuantitySufficient(0.2, Number.NaN)).toBe(false);
    expect(isInventoryQuantitySufficient(0.2, -1)).toBe(false);
  });
});
