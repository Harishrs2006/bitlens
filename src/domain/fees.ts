import type { Sats } from "./types";

/** Segwit rule: 1 virtual byte = 4 weight units. */
export const WEIGHT_UNITS_PER_VBYTE = 4;

export function vsizeFromWeight(weight: number): number {
  return Math.ceil(weight / WEIGHT_UNITS_PER_VBYTE);
}

/**
 * Fee rate in sat/vB as an exact decimal string with 2 decimals (rounded half up),
 * computed with integer math. Returns null if vsize is not positive.
 */
export function feeRate(fee: Sats, vsize: number): string | null {
  if (!Number.isInteger(vsize) || vsize <= 0) return null;
  const v = BigInt(vsize);
  const hundredths = (fee * 100n * 2n + v) / (v * 2n); // round half up
  const whole = hundredths / 100n;
  const frac = (hundredths % 100n).toString().padStart(2, "0");
  return `${whole}.${frac}`;
}
