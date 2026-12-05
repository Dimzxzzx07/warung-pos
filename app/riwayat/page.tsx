"use client";

import { useMemo, useState } from "react";
import { ReceiptText, Filter } from "lucide-react";
import { useStore, groupByDay } from "@/lib/store";
import { Transaction, PaymentMethod, METHOD_SHORT } from "@/lib/types";
import { rupiah, fmtTime } from "@/lib/format";
import { ReceiptModal } from "@/components/ReceiptModal";

const FILTERS: { id: PaymentMethod | "all"; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "cash", label: "Cash" },
  { id: "debit", label: "Debit" },
  { id: "kredit", label: "Kredit" },
  { id: "qris", label: "QRIS" },
];

const METHOD_COLOR: Record<PaymentMethod, string> = {
  cash: "bg-emerald-100 text-emerald-700",
  debit: "bg-sky-100 text-sky-700",
  kredit: "bg-violet-100 text-violet-700",
  qris: "bg-amber-100 text-amber-700",
};

export default function RiwayatPage() {
  const { transactions } = useStore();
  const [filter, setFilter] = useState<PaymentMethod | "all">("all");
  const [selected, setSelected] = useState<Transaction | null>(null);

  const filtered = useMemo(
    () =>
      transactions
        .filter((t) => (filter === "all" ? true : t.method === filter))
        .sort((a, b) => b.paidAt - a.paidAt),
    [transactions, filter]
  );

  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const totalAll = filtered.reduce((s, t) => s + t.total, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Riwayat Transaksi</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {filtered.length} transaksi · total {rupiah(totalAll)}. Ketuk transaksi untuk melihat/cetak
          ulang struk.
        </p>
      </div>

      {/* Filter metode */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Filter size={14} className="shrink-0 text-zinc-400" />
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === f.id
                ? "bg-zinc-900 text-white"
                : "border border-zinc-200 bg-white text-zinc-500 hover:border-zinc-400"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center">
          <ReceiptText size={40} className="text-zinc-300" />
          <p className="text-sm font-semibold text-zinc-600">Belum ada transaksi</p>
          <p className="text-xs text-zinc-400">
            Riwayat pembayaran akan muncul di sini setelah ada penjualan di Kasir.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => {
            const dayTotal = g.txs.reduce((s, t) => s + t.total, 0);
            return (
              <div key={g.day}>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-zinc-800">{g.label}</h2>
                  <span className="text-xs font-semibold text-zinc-400">{rupiah(dayTotal)}</span>
                </div>
                <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                  <ul className="divide-y divide-zinc-100">
                    {g.txs.map((t) => (
                      <li key={t.id}>
                        <button
                          onClick={() => setSelected(t)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-zinc-50"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-[10px] font-black text-zinc-500">
                            #{String(t.no).padStart(3, "0")}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[9px] font-black ${METHOD_COLOR[t.method]}`}
                              >
                                {METHOD_SHORT[t.method]}
                              </span>
                              <span className="text-xs text-zinc-400">{fmtTime(t.paidAt)}</span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                              {t.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-zinc-900">
                            {rupiah(t.total)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReceiptModal tx={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
