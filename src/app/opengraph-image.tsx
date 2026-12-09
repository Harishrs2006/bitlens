import { ogImage, OG_SIZE } from "@/lib/og";

export const alt = "BitLens: See inside every Bitcoin transaction";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage(
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>See inside every Bitcoin transaction.</div>
      <div style={{ fontSize: 32, color: "#9a9aa6" }}>Inputs, outputs, fees and confirmations, drawn from the real blockchain.</div>
    </div>,
  );
}
