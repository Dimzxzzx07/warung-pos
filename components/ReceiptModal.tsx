"use client";

import { useState } from "react";
import { X, Printer, FileDown, Bluetooth, Loader2, Plus } from "lucide-react";
import { Transaction } from "@/lib/types";
import { useStore } from "@/lib/store";
import { buildReceipt, receiptNo } from "@/lib/receipt";
import { printReceiptEscPos, bluetoothSupported } from "@/lib/printer";
import { fmtDateTime } from "@/lib/format";

interface Props {
  tx: Transaction | null;
  onClose: () => void;
  onNew?: () => void;
}

export function ReceiptModal({ tx, onClose, onNew }: Props) {
  const { settings } = useStore();
  const [printing, setPrinting] = useState(false);
  const [printMsg, setPrintMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!tx) return null;
  const r = buildReceipt(tx, settings, settings.paperWidth || 32);

  const handleBluetooth = async () => {
    setPrinting(true);
    setPrintMsg(null);
    try {
      await printReceiptEscPos(tx, settings);
      setPrintMsg({ ok: true, text: "Struk terkirim ke printer. Jika tidak tercetak, cek kertas/tinta printer." });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setPrintMsg({ ok: false, text: msg });
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-zinc-100 p-5 shadow-2xl">
        {/* Header (tidak ikut tercetak) */}
        <div className="no-print mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bluetooth size={18} className="text-emerald-600" />
            <h3 className="text-base font-bold text-zinc-900">Struk Digital</h3>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {/* Kertas struk — area ini yang tercetak */}
        <div className="print-area thermal-paper mx-auto w-full max-w-[340px] rounded-lg border border-zinc-200 px-4 py-5 shadow-sm">
          <div className="text-center">
            <p className="text-sm font-black tracking-wide">{r.header[0]}</p>
            {r.header.slice(1).map((l, i) => (
              <p key={i} className="mt-0.5 text-[11px] leading-tight">
                {l}
              </p>
            ))}
          </div>

          <div className="my-3 border-t border-dashed border-zinc-400" />

          <div className="space-y-0.5 text-[11px]">
            {r.meta.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>

          <div className="my-3 border-t border-dashed border-zinc-400" />

          <div className="space-y-1.5 text-[11px]">
            {r.items.map((item, i) => (
              <div key={i}>
                <p className="font-semibold">{item.left}</p>
                <p className="text-right">{item.amount}</p>
              </div>
            ))}
          </div>

          <div className="my-3 border-t border-dashed border-zinc-400" />

          <div className="space-y-1 text-[11px]">
            <p className="flex items-center justify-between border-t-2 border-zinc-800 pt-1.5 text-sm font-black">
              <span>TOTAL</span>
              <span>{r.total.replace("TOTAL ", "")}</span>
            </p>
            {r.cash && (
              <p className="flex items-center justify-between">
                <span>TUNAI</span>
                <span>{r.cash.replace("TUNAI ", "")}</span>
              </p>
            )}
            {r.change && (
              <p className="flex items-center justify-between font-semibold">
                <span>KEMBALI</span>
                <span>{r.change.replace("KEMBALI ", "")}</span>
              </p>
            )}
            {r.extra.map((l, i) => (
              <p key={i} className="pt-1">
                {l}
              </p>
            ))}
          </div>

          <div className="my-3 border-t border-dashed border-zinc-400" />

          <div className="text-center text-[11px]">
            {r.footer.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
            <p className="mt-2 text-[9px] text-zinc-400">
              Struk {receiptNo(tx.no)} · {fmtDateTime(tx.paidAt)}
            </p>
          </div>
        </div>

        {/* Tombol aksi */}
        <div className="no-print mt-4 space-y-2">
          <button
            onClick={handleBluetooth}
            disabled={printing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {printing ? <Loader2 size={16} className="animate-spin" /> : <Printer size={16} />}
            Cetak via Printer Bluetooth
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white py-2.5 text-sm font-semibold text-zinc-700 hover:border-emerald-500 hover:text-emerald-600"
            >
              <FileDown size={15} /> Cetak / PDF
            </button>
            {onNew ? (
              <button
                onClick={onNew}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                <Plus size={15} /> Transaksi Baru
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex flex-1 items-center justify-center rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Tutup
              </button>
            )}
          </div>
          {printMsg && (
            <p
              className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                printMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
              }`}
            >
              {printMsg.text}
            </p>
          )}
          {!bluetoothSupported() && (
            <p className="text-center text-[10px] text-zinc-400">
              Cetak Bluetooth tersedia di Chrome/Edge via HTTPS. Gunakan tombol Cetak/PDF sebagai
              alternatif.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
