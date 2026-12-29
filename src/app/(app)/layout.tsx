import Link from "next/link";
import { Janome } from "@/components/Janome";
import { LogsProvider } from "@/components/LogsProvider";
import { NavBar } from "@/components/NavBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LogsProvider>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-label text-xl">
          <Janome className="size-7 text-ai" />
          ききちょこ
        </Link>
        <Link href="/settings" className="flex min-h-11 items-center text-sm text-muted">
          設定
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-36">{children}</main>
      <NavBar />
    </LogsProvider>
  );
}
