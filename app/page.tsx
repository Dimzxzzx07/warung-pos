"use client";

import Link from "next/link";
import {
  Wallet,
  TrendingUp,
  CalendarDays,
  Receipt,
  ScanLine,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { incomeStats, lastNDaysSeries, lowStock } from "@/lib/stats";
import { rupiah, fmtTime } from "@/lib/format";
import { METHOD_LABEL } from "@/lib/types";
import { MiniChart } from "@/components/MiniChart";

export default function DashboardPage() {
  const { products, transactions, settings } = useStore();
  const stats = incomeStats(transactions);
  const series = lastNDaysSeries(transactions, 7);
  const low = lowStock(products);
  const recent = [...transactions].sort((a, b) => b.paidAt - a.paidAt).slice(0, 5);

  const cards = [
    {
      label: "Penghasilan Hari Ini",
      value: rupiah(stats.todayIncome),
      sub: `${stats.todayCount} transaksi`,
      icon: Wallet,
      accent: "bg-emerald-600",
    },
    {
      label: "Penghasilan Total",
      value: rupiah(stats.totalIncome),
      sub: `${stats.totalCount} transaksi total`,
      icon: TrendingUp,
      accent: "bg-zinc-900",
    },
    {
      label: "Rata-rata Harian",
      value: rupiah(stats.avgDaily),
      sub: `dalam ${stats.dayCount} hari berjualan`,
      icon: CalendarDays,
      accent: "bg-sky-600",
    },
    {
      label: "Transaksi Hari Ini",
      value: String(stats.todayCount),
      sub: `${products.length} produk terdaftar`,
      icon: Receipt,
      accent: "bg-amber-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Sambutan */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
            Halo, {settings.storeName}!
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Ringkasan penghasilan dan aktivitas warung Anda hari ini.
          </p>
        </div>
        <Link
          href="/kasir"
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <ScanLine size={18} /> Buka Kasir
        </Link>
      </div>

      {/* Kartu statistik */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {cards.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-white ${accent}`}>
              <Icon size={17} />
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              {label}
            </p>
            <p className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-zinc-900 lg:text-xl">
              {value}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400">{sub}</p>
          </div>
        ))}
      </div>

      {/* Grafik 7 hari + transaksi terakhir */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm lg:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900">Penghasilan 7 Hari Terakhir</h2>
            <Link href="/laporan" className="text-xs font-semibold text-emerald-600 hover:underline">
              Laporan lengkap →
            </Link>
          </div>
          <MiniChart labels={series.labels} values={series.values} />
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900">Transaksi Terakhir</h2>
            <Link href="/riwayat" className="text-xs font-semibold text-emerald-600 hover:underline">
              Semua →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-400">
              Belum ada transaksi. Mulai jualan di halaman Kasir!
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {recent.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-zinc-800">
                      #{String(t.no).padStart(4, "0")} · {METHOD_LABEL[t.method]}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {t.items.length} item · {fmtTime(t.paidAt)}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-emerald-600">
                    {rupiah(t.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Stok menipis */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <div className="mb-2 flex items-center gap-2">
          <AlertTriangle size={16} className="text-amber-600" />
          <h2 className="text-sm font-bold text-amber-800">
            Stok Menipis ({low.length} produk)
          </h2>
          <Link href="/produk" className="ml-auto flex items-center text-xs font-semibold text-amber-700 hover:underline">
            Kelola produk <ArrowRight size={12} />
          </Link>
        </div>
        {low.length === 0 ? (
          <p className="text-xs text-amber-600">Semua stok aman. Kerja bagus!</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {low.slice(0, 8).map((p) => (
              <span
                key={p.id}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 shadow-sm"
              >
                {p.name} ·{" "}
                <span className={p.stock === 0 ? "text-red-600" : "text-amber-600"}>
                  sisa {p.stock}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
