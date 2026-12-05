"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ScanLine,
  Plus,
  Minus,
  Trash2,
  ShoppingBasket,
  Keyboard,
  PackagePlus,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { CartEntry, Transaction } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { BarcodeScanner } from "@/components/BarcodeScanner";
import { PaymentModal } from "@/components/PaymentModal";
import { ReceiptModal } from "@/components/ReceiptModal";

export default function KasirPage() {
  const { getProductByBarcode } = useStore();

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [manualCode, setManualCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; barcode?: string } | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);

  const total = useMemo(() => cart.reduce((s, it) => s + it.price * it.qty, 0), [cart]);

  const addByBarcode = useCallback(
    (code: string) => {
      const c = code.trim();
      if (!c) return;
      const product = getProductByBarcode(c);
      if (!product) {
        setNotice({
          ok: false,
          text: `Barcode ${c} belum terdaftar. Tambahkan produknya terlebih dahulu.`,
          barcode: c,
        });
        return;
      }
      if (product.stock <= 0) {
        setNotice({
          ok: false,
          text: `Stok "${product.name}" habis (0). Tambah stok di halaman Produk.`,
        });
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex((it) => it.productId === product.id);
        if (idx >= 0) {
          if (prev[idx].qty >= product.stock) {
            setNotice({ ok: false, text: `Stok "${product.name}" hanya ${product.stock}.` });
            return prev;
          }
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            barcode: product.barcode,
            name: product.name,
            price: product.price,
            qty: 1,
            stock: product.stock,
          },
        ];
      });
      setNotice({ ok: true, text: `"${product.name}" ditambahkan ke keranjang.` });
    },
    [getProductByBarcode]
  );

  const changeQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const item = prev.find((it) => it.productId === productId);
      if (item && delta > 0 && item.qty >= item.stock) {
        setNotice({ ok: false, text: `Stok "${item.name}" hanya ${item.stock}.` });
        return prev;
      }
      return prev
        .map((it) => (it.productId === productId ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0);
    });
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((it) => it.productId !== productId));
  };

  const handleManualSubmit = () => {
    if (!manualCode.trim()) return;
    addByBarcode(manualCode);
    setManualCode("");
  };

  const onPaymentSuccess = (tx: Transaction) => {
    setPayOpen(false);
    setReceiptTx(tx);
    setCart([]);
    setNotice({
      ok: true,
      text: `Transaksi #${String(tx.no).padStart(4, "0")} berhasil! Stok otomatis dikurangi.`,
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Kasir</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Scan barcode produk (EAN-13 / UPC) untuk menambah ke keranjang, lalu tekan Bayar.
        </p>
      </div>

      {/* Scan & input manual */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => setScanning(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <ScanLine size={18} /> Mulai Scan Barcode
          </button>
          <div className="flex flex-1 gap-2">
            <div className="flex flex-1 items-center rounded-xl border border-zinc-300 px-3 focus-within:border-emerald-500">
              <Keyboard size={15} className="shrink-0 text-zinc-400" />
              <input
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.replace(/[^\d]/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && handleManualSubmit()}
                inputMode="numeric"
                placeholder="Ketik barcode manual..."
                className="w-full bg-transparent px-2 py-3 font-mono text-sm outline-none"
              />
            </div>
            <button
              onClick={handleManualSubmit}
              disabled={!manualCode.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-bold text-white hover:bg-zinc-800 disabled:opacity-40"
            >
              <Plus size={15} /> Tambah
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`mt-3 flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-xs ${
              notice.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
            }`}
          >
            <span className="flex-1">{notice.text}</span>
            {notice.barcode && (
              <Link
                href={`/produk?barcode=${notice.barcode}`}
                className="flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700"
              >
                <PackagePlus size={13} /> Daftarkan produk ini
              </Link>
            )}
            <button
              onClick={() => setNotice(null)}
              className="text-[11px] font-semibold underline opacity-70"
            >
              tutup
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Keranjang */}
        <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
              <ShoppingBasket size={16} className="text-emerald-600" />
              Keranjang ({cart.reduce((s, it) => s + it.qty, 0)} item)
            </h2>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:underline"
              >
                <Trash2 size={13} /> Kosongkan
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <ScanLine size={36} className="text-zinc-300" />
              <p className="text-sm font-semibold text-zinc-500">Keranjang masih kosong</p>
              <p className="text-xs text-zinc-400">
                Scan barcode produk, atau ketik kodenya secara manual di atas.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {cart.map((it) => (
                <li key={it.productId} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-zinc-900">{it.name}</p>
                    <p className="text-[11px] text-zinc-400">
                      {it.barcode} · {rupiah(it.price)} × {it.qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => changeQty(it.productId, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      aria-label="Kurangi"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-zinc-900">{it.qty}</span>
                    <button
                      onClick={() => changeQty(it.productId, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      aria-label="Tambah"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <span className="w-24 text-right text-sm font-bold text-zinc-900">
                    {rupiah(it.price * it.qty)}
                  </span>
                  <button
                    onClick={() => removeItem(it.productId)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-red-50 hover:text-red-500"
                    aria-label="Hapus item"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Ringkasan */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-zinc-900">Ringkasan</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-zinc-500">
                <span>Jumlah jenis item</span>
                <span className="font-semibold text-zinc-700">{cart.length}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Total barang</span>
                <span className="font-semibold text-zinc-700">
                  {cart.reduce((s, it) => s + it.qty, 0)}
                </span>
              </div>
              <div className="border-t border-dashed border-zinc-200 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-zinc-900">Total Bayar</span>
                  <span className="text-2xl font-extrabold tracking-tight text-emerald-600">
                    {rupiah(total)}
                  </span>
                </div>
              </div>
            </div>
            <button
              disabled={cart.length === 0}
              onClick={() => setPayOpen(true)}
              className="mt-4 w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Bayar Sekarang
            </button>
            <p className="mt-2 text-center text-[10px] text-zinc-400">
              Cash · Debit/Kredit (NFC) · QRIS (DANA Gapura)
            </p>
          </div>
        </div>
      </div>

      {/* Scanner */}
      <BarcodeScanner
        open={scanning}
        onClose={() => setScanning(false)}
        onResult={(code) => {
          setScanning(false);
          addByBarcode(code);
        }}
        title="Scan Barcode Produk"
      />

      {/* Pembayaran */}
      <PaymentModal
        open={payOpen}
        items={cart}
        total={total}
        onClose={() => setPayOpen(false)}
        onSuccess={onPaymentSuccess}
      />

      {/* Struk */}
      <ReceiptModal
        tx={receiptTx}
        onClose={() => setReceiptTx(null)}
        onNew={() => {
          setReceiptTx(null);
          setNotice(null);
        }}
      />
    </div>
  );
}
