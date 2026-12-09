/** Loading placeholder sized like the real page so content does not jump when it arrives. */
export function TxSkeleton({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6" aria-busy="true" aria-live="polite">
      <p className="sr-only">{label}</p>
      <div className="mb-6 h-[3.25rem] rounded-xl border border-line bg-surface" />
      <div className="mb-5 h-[7.5rem] sm:h-[6.5rem]" />
      <div className="mb-5 h-[6.5rem] animate-pulse rounded-lg border border-line bg-surface sm:h-[4.25rem]" />
      <div className="h-[28rem] animate-pulse rounded-lg border border-line bg-surface" />
    </div>
  );
}
