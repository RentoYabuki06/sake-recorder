"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavBar() {
  const path = usePathname();
  const item = (href: string, label: string) => (
    <Link
      href={href}
      aria-current={path === href ? "page" : undefined}
      className={`flex min-h-14 items-center justify-center text-sm ${path === href ? "font-bold text-ai" : "text-muted"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-3xl grid-cols-3 items-center">
        {item("/", "記録")}
        <Link
          href="/new"
          aria-label="撮る: お酒を記録する"
          className="-mt-7 justify-self-center rounded-full bg-surface p-1 shadow-md"
        >
          <span className="grid size-16 place-items-center rounded-full border-8 border-ai bg-surface text-sm font-bold text-ai">
            撮る
          </span>
        </Link>
        {item("/recommend", "おすすめ")}
      </div>
    </nav>
  );
}
