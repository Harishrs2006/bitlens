import type { Sats } from "./types";

export const SATS_PER_BTC = 100_000_000n;

/** Converts a provider JSON number to bigint sats. Rejects non-integers and unsafe values. */
export function toSats(n: number): Sats {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`Invalid satoshi amount: ${n}`);
  return BigInt(n);
}

/** Formats sats as an exact BTC string with 8 decimals, using integer math only. */
export function formatBtc(sats: Sats): string {
  const neg = sats < 0n;
  const abs = neg ? -sats : sats;
  const whole = abs / SATS_PER_BTC;
  const frac = (abs % SATS_PER_BTC).toString().padStart(8, "0");
  return `${neg ? "-" : ""}${whole}.${frac}`;
}

/** Groups digits with commas, e.g. 1234567n -> "1,234,567". */
export function formatSats(sats: Sats): string {
  return sats.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
