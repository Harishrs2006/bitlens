import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared social-card frame: near-black surface, thin border, one orange accent. */
export function ogImage(children: ReactNode) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#08080a", color: "#ececf0", padding: 64, border: "2px solid #24242b", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 600 }}>
          <svg width="44" height="44" viewBox="0 0 32 32">
            <circle cx="15" cy="15" r="7" fill="none" stroke="#f7931a" strokeWidth="2.5" />
            <path d="M20.5 20.5 26 26" stroke="#f7931a" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="15" cy="15" r="2" fill="#ececf0" />
          </svg>
          BitLens
        </div>
        {children}
        <div style={{ fontSize: 24, color: "#858590" }}>Real Bitcoin data, explained.</div>
      </div>
    ),
    OG_SIZE,
  );
}
