export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-faint sm:px-6">
        <p>Data comes from the public mempool.space API. BitLens never asks for private keys, seed phrases or wallet access.</p>
        <p>Address owners cannot be identified from the blockchain, and BitLens does not try to.</p>
      </div>
    </footer>
  );
}
