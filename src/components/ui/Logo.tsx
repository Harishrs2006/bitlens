export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="15" cy="15" r="7" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      <path d="M20.5 20.5 26 26" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="15" cy="15" r="2" fill="var(--text)" />
    </svg>
  );
}
