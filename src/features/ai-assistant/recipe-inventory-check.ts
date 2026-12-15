/** Matches the gateway tolerance for quantities calculated from converted inventory units. */
export function isInventoryQuantitySufficient(required: number, available: number): boolean {
  if (!Number.isFinite(required) || !Number.isFinite(available) || required < 0 || available < 0) {
    return false;
  }
  const tolerance = Number.EPSILON * Math.max(required, available, 1) * 8;
  return required - available <= tolerance;
}
