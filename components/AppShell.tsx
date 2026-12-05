"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ScanLine,
  Package,
  BarChart3,
  ReceiptText,
  Settings,
  Store,
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { ReactNode } from "react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/kasir", label: "Kasir", icon: ScanLine },
  { href: "/produk", label: "Produk", icon: Package },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
  { href: "/riwayat", label: "Riwayat", icon: ReceiptText },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, settings } = useStore();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Store size={24} />
          </div>
          <p className="text-sm font-semibold text-zinc-700">{settings.storeName} POS</p>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-500" />
          </div>
        </div>
      </div>
    );
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-white">
      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-zinc-200 bg-white md:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Store size={20} />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-zinc-900">WarungKu POS</p>
            <p className="text-xs text-zinc-500">{settings.storeName}</p>
          </div>
        </div>
        <nav className="mt-2 flex-1 space-y-1 px-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive(href)
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-zinc-100 px-3 py-3">
          <Link
            href="/pengaturan"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive("/pengaturan")
                ? "bg-emerald-50 text-emerald-700"
                : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            }`}
          >
            <Settings size={18} />
            Pengaturan
          </Link>
        </div>
      </aside>

      {/* Header — mobile */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Store size={16} />
          </div>
          <span className="text-sm font-bold text-zinc-900">WarungKu POS</span>
        </Link>
        <Link
          href="/pengaturan"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
          aria-label="Pengaturan"
        >
          <Settings size={18} />
        </Link>
      </header>

      {/* Konten */}
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10 md:pl-[17.5rem]">
        {children}
      </main>

      {/* Bottom nav — mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium ${
              isActive(href) ? "text-emerald-600" : "text-zinc-400"
            }`}
          >
            <Icon size={20} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
