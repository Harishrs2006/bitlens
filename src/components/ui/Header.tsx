import Link from "next/link";
import { LogoMark } from "./Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="BitLens home">
          <LogoMark />
          <span>BitLens</span>
        </Link>
        <a
          href="https://github.com/Harishrs2006/bitlens"
          className="text-sm text-muted transition-colors hover:text-text"
          target="_blank"
          rel="noopener noreferrer"
        >
          Source on GitHub
        </a>
      </div>
    </header>
  );
}
