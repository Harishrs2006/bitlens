/** Hex string -> bytes, or null if it is not valid hex. */
export function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** SegWit serialization has marker 0x00 and flag 0x01 right after the 4-byte version. */
export function hasWitness(raw: Uint8Array): boolean {
  return raw.length > 6 && raw[4] === 0x00 && raw[5] === 0x01;
}

export type Sha256d = (data: Uint8Array) => Promise<Uint8Array>;

/** Real implementation using the browser/Node WebCrypto API. */
export const sha256d: Sha256d = async (data) => {
  const buf = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
  const once = await crypto.subtle.digest("SHA-256", buf);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", once));
};

export type HashCheck =
  | { status: "verified" }
  | { status: "mismatch" }
  | { status: "skipped"; reason: string };

/**
 * Proves the raw transaction hex really is the transaction the TXID names: TXID = reverse(SHA256d(raw)).
 * Only possible for non-SegWit serialization (SegWit TXIDs hash the data without witness, which we do not strip).
 */
export async function verifyTxid(rawHex: string, txid: string, hash: Sha256d = sha256d): Promise<HashCheck> {
  const raw = hexToBytes(rawHex);
  if (!raw) return { status: "mismatch" };
  if (hasWitness(raw)) return { status: "skipped", reason: "This transaction has witness data. Its TXID is computed over the data without the witness, so the check is not performed here." };
  const h = await hash(raw);
  const hex = Array.from(h).reverse().map((x) => x.toString(16).padStart(2, "0")).join("");
  return hex === txid ? { status: "verified" } : { status: "mismatch" };
}
