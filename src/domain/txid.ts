const TXID_RE = /^[0-9a-f]{64}$/;

/** Returns the lowercase TXID if valid (surrounding whitespace is trimmed), otherwise null. */
export function parseTxid(input: string): string | null {
  const s = input.trim().toLowerCase();
  return TXID_RE.test(s) ? s : null;
}
