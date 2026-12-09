export interface ScriptInfo {
  label: string;
  description: string;
}

/** Plain-English names for the script types reported by the data provider. */
const INFO: Record<string, ScriptInfo> = {
  p2pk: { label: "Pay to Public Key", description: "The earliest Bitcoin output style (2009-2010): coins are locked directly to a public key. There is no address for it." },
  p2pkh: { label: "Pay to Public Key Hash (legacy)", description: "The classic address style that starts with 1. Coins are locked to the hash of a public key." },
  p2sh: { label: "Pay to Script Hash", description: "An address style that starts with 3. Coins are locked to the hash of a script, often used for multisig or wrapped SegWit." },
  v0_p2wpkh: { label: "Native SegWit (P2WPKH)", description: "A modern address style that starts with bc1q. Cheaper to spend than legacy because signatures live in the witness." },
  v0_p2wsh: { label: "Native SegWit script (P2WSH)", description: "A bc1q address locking coins to a script hash, commonly used for multisig." },
  v1_p2tr: { label: "Taproot (P2TR)", description: "The newest address style, starting with bc1p. It supports Schnorr signatures and hides complex spending conditions." },
  op_return: { label: "OP_RETURN (data)", description: "Carries a small piece of data instead of coins. It can never be spent." },
  multisig: { label: "Bare multisig", description: "Requires signatures from several keys. Rare today because P2SH and P2WSH are preferred." },
  provably_unspendable: { label: "Provably unspendable", description: "A script that no one can ever spend." },
  unknown: { label: "Non-standard script", description: "A script that does not match any common template, so it has no standard address." },
};

export function scriptInfo(type: string): ScriptInfo {
  return INFO[type] ?? { label: type, description: "A script type BitLens does not have a description for." };
}

export interface OpReturnData {
  hex: string;
  /** Only set if every byte is printable ASCII. Never interpreted further. */
  text: string | null;
}

/** Extracts the first data push of an OP_RETURN script (hex in, hex/text out). Returns null if it is not one. */
export function decodeOpReturn(scriptHex: string): OpReturnData | null {
  if (!/^([0-9a-f]{2})+$/i.test(scriptHex) || !scriptHex.toLowerCase().startsWith("6a")) return null;
  const b = scriptHex.match(/../g)!.map((h) => parseInt(h, 16));
  let i = 1;
  if (i >= b.length) return { hex: "", text: "" };
  let len = 0;
  const op = b[i]!;
  if (op <= 0x4b) {
    len = op;
    i += 1;
  } else if (op === 0x4c) {
    len = b[i + 1] ?? 0;
    i += 2;
  } else if (op === 0x4d) {
    len = (b[i + 1] ?? 0) | ((b[i + 2] ?? 0) << 8);
    i += 3;
  } else return null;
  const data = b.slice(i, i + len);
  if (data.length !== len) return null;
  const printable = data.length > 0 && data.every((x) => x >= 0x20 && x <= 0x7e);
  return { hex: data.map((x) => x.toString(16).padStart(2, "0")).join(""), text: printable ? String.fromCharCode(...data) : null };
}
