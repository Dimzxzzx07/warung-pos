"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Banknote,
  CreditCard,
  QrCode,
  X,
  Loader2,
  Nfc,
  RefreshCw,
  CheckCircle2,
  Clock,
  ArrowLeft,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { CartEntry, Transaction, PaymentMethod } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { newPartnerReferenceNo, gapuraCreateOrder, gapuraQueryPayment } from "@/lib/gapura";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  open: boolean;
  items: CartEntry[];
  total: number;
  onClose: () => void;
  onSuccess: (tx: Transaction) => void;
}

type Step = "method" | "cash" | "card" | "qris";

const METHODS: { id: PaymentMethod; label: string; desc: string; icon: typeof Banknote }[] = [
  { id: "cash", label: "Cash", desc: "Uang tunai", icon: Banknote },
  { id: "debit", label: "Debit", desc: "Kartu via NFC", icon: CreditCard },
  { id: "kredit", label: "Kredit", desc: "Kartu via NFC", icon: CreditCard },
  { id: "qris", label: "QRIS", desc: "DANA Gapura", icon: QrCode },
];

export function PaymentModal({ open, items, total, onClose, onSuccess }: Props) {
  const { checkout, settings } = useStore();

  const [step, setStep] = useState<Step>("method");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cash
  const [cashInput, setCashInput] = useState("");

  // Kartu NFC
  const [cardPhase, setCardPhase] = useState<"idle" | "scanning" | "processing">("idle");
  const [cardError, setCardError] = useState<string | null>(null);

  // QRIS
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const [refNo, setRefNo] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [qrisStatus, setQrisStatus] = useState<"pending" | "paid">("pending");
  const [checking, setChecking] = useState(false);
  const [autoChecking, setAutoChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [qrisError, setQrisError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const nfcSupported = typeof window !== "undefined" && "NDEFReader" in window;

  // Reset saat modal dibuka
  useEffect(() => {
    if (open) {
      setStep("method");
      setMethod("cash");
      setBusy(false);
      setError(null);
      setCashInput("");
      setCardPhase("idle");
      setCardError(null);
      setQrUrl(null);
      setRedirectUrl(null);
      setRefNo(null);
      setQrisStatus("pending");
      setChecking(false);
      setAutoChecking(false);
      setLastChecked(null);
      setQrisError(null);
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const finalize = useCallback(
    async (m: PaymentMethod, meta?: { cashReceived?: number; change?: number; referenceNo?: string; authCode?: string; nfcTagId?: string }) => {
      setBusy(true);
      setError(null);
      try {
        const tx = await checkout(
          items.map((it) => ({
            productId: it.productId,
            barcode: it.barcode,
            name: it.name,
            price: it.price,
            qty: it.qty,
          })),
          m,
          meta
        );
        onSuccess(tx);
      } catch (e: any) {
        setError(e?.message ?? "Gagal menyimpan transaksi");
      } finally {
        setBusy(false);
      }
    },
    [checkout, items, onSuccess]
  );

  const doCheck = useCallback(
    async (ref: string, silent: boolean) => {
      if (!ref) return;
      if (!silent) setChecking(true);
      try {
        const res = await gapuraQueryPayment(settings, ref);
        setLastChecked(new Date().toLocaleTimeString("id-ID"));
        if (res.status === "paid") {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setQrisStatus("paid");
          await finalize("qris", { referenceNo: ref });
        } else if (res.status === "failed" || res.status === "expired") {
          setQrisError(`Pembayaran ${res.status === "failed" ? "gagal" : "kedaluwarsa"}. Buat QR baru.`);
        } else if (!silent) {
          setQrisStatus("pending");
          setError(null);
        }
      } catch (e: any) {
        if (!silent) setQrisError(e?.message ?? "Gagal memeriksa status pembayaran");
      } finally {
        if (!silent) setChecking(false);
      }
    },
    [settings, finalize]
  );

  // QRIS: buat order + auto-poll status setiap 5 detik
  useEffect(() => {
    if (step !== "qris" || !open) return;
    let cancelled = false;
    const ref = newPartnerReferenceNo();
    setRefNo(ref);
    setQrUrl(null);
    setQrisError(null);
    setQrisStatus("pending");

    (async () => {
      try {
        setChecking(true);
        const order = await gapuraCreateOrder(settings, total, ref);
        if (cancelled) return;
        setDemoMode(order.demo);
        const payload = order.qrString || order.webRedirectUrl || "";
        const QR = (await import("qrcode")).default;
        const url = await QR.toDataURL(payload, { width: 360, margin: 1 });
        if (cancelled) return;
        setQrUrl(url);
        if (order.webRedirectUrl) setRedirectUrl(order.webRedirectUrl);
        setChecking(false);
        // Langsung cek sekali (mode demo bisa langsung lunas jika QR lama)
        void doCheck(ref, true);
      } catch (e: any) {
        if (!cancelled) {
          setQrisError(e?.message ?? "Gagal membuat QRIS");
          setChecking(false);
        }
      }
    })();

    intervalRef.current = setInterval(() => {
      setAutoChecking(true);
      void doCheck(ref, true).finally(() => setAutoChecking(false));
    }, 5000);

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [step, open, settings, total, doCheck]);

  // NFC kartu debit/kredit
  const authorize = useCallback(
    (tag?: string) => {
      setCardPhase("processing");
      setTimeout(() => {
        const authCode = String(Math.floor(100000 + Math.random() * 900000));
        void finalize(method, { authCode, nfcTagId: tag });
      }, 1300);
    },
    [finalize, method]
  );

  const startNfc = useCallback(async () => {
    setCardError(null);
    setCardPhase("scanning");
    try {
      const NDEF = (window as any).NDEFReader;
      const ndef = new NDEF();
      await ndef.scan();
      ndef.onreading = (event: any) => {
        authorize(event?.serialNumber ? `SN:${event.serialNumber}` : "kartu-terdeteksi");
      };
      ndef.onreadingerror = () => {
        setCardPhase("idle");
        setCardError("Pembacaan NFC gagal. Dekatkan kartu ke pembaca lalu coba lagi.");
      };
    } catch (e: any) {
      setCardPhase("idle");
      setCardError("NFC tidak dapat diaktifkan: " + (e?.message ?? e));
    }
  }, [authorize]);

  if (!open) return null;

  const cashReceived = Number(cashInput.replace(/\D/g, "")) || 0;
  const change = cashReceived - total;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              {step === "method"
                ? "Pilih Metode Pembayaran"
                : step === "cash"
                  ? "Pembayaran Tunai"
                  : step === "card"
                    ? `Pembayaran Kartu ${method === "kredit" ? "Kredit" : "Debit"}`
                    : "Pembayaran QRIS"}
            </h3>
            <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-emerald-600">
              {rupiah(total)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {step !== "method" && !busy && (
              <button
                onClick={() => setStep("method")}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Kembali"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}

        {/* Pilih metode */}
        {step === "method" && (
          <div className="grid grid-cols-2 gap-3">
            {METHODS.map(({ id, label, desc, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setMethod(id);
                  setStep(id === "cash" ? "cash" : id === "qris" ? "qris" : "card");
                }}
                className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-5 transition-all hover:border-emerald-500 hover:bg-emerald-50 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600">
                  <Icon size={22} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-zinc-900">{label}</p>
                  <p className="text-[11px] text-zinc-500">{desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Cash */}
        {step === "cash" && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-zinc-600">Uang diterima</label>
              <div className="mt-1 flex items-center rounded-xl border border-zinc-300 px-3 focus-within:border-emerald-500">
                <span className="text-sm font-semibold text-zinc-400">Rp</span>
                <input
                  value={cashInput ? Number(cashInput).toLocaleString("id-ID") : ""}
                  onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  placeholder="0"
                  className="w-full bg-transparent px-2 py-2.5 text-lg font-bold outline-none"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[total, 50000, 100000, 150000].map((v, i) => (
                <button
                  key={i}
                  onClick={() => setCashInput(String(v))}
                  className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-emerald-500 hover:text-emerald-600"
                >
                  {i === 0 ? "Uang pas" : rupiah(v)}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2.5">
              <span className="text-xs font-semibold text-zinc-600">Kembalian</span>
              <span className={`text-sm font-bold ${change >= 0 ? "text-emerald-600" : "text-zinc-400"}`}>
                {change >= 0 ? rupiah(change) : "Kurang " + rupiah(-change)}
              </span>
            </div>
            <button
              disabled={change < 0 || busy}
              onClick={() => finalize("cash", { cashReceived, change })}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Selesaikan Pembayaran
            </button>
          </div>
        )}

        {/* Kartu NFC */}
        {step === "card" && (
          <div className="space-y-4">
            <div className="flex flex-col items-center rounded-2xl bg-zinc-50 px-4 py-6">
              <div
                className={`flex h-16 w-16 items-center justify-center rounded-full ${
                  cardPhase === "processing" ? "bg-emerald-600 text-white" : "bg-zinc-200 text-zinc-500"
                } ${cardPhase === "scanning" ? "animate-pulse" : ""}`}
              >
                {cardPhase === "processing" ? (
                  <Loader2 size={28} className="animate-spin" />
                ) : (
                  <Nfc size={28} />
                )}
              </div>
              <p className="mt-3 text-center text-sm font-semibold text-zinc-800">
                {cardPhase === "idle" && "Dekatkan kartu ke pembaca NFC"}
                {cardPhase === "scanning" && "Menunggu kartu didekatkan..."}
                {cardPhase === "processing" && "Memproses otorisasi kartu..."}
              </p>
              <p className="mt-1 text-center text-xs text-zinc-500">
                Fitur NFC membaca kehadiran kartu (Web NFC) untuk menyelesaikan pembayaran.
              </p>
            </div>

            {cardError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{cardError}</p>
            )}

            <div className="space-y-2">
              {nfcSupported ? (
                <button
                  disabled={cardPhase !== "idle" || busy}
                  onClick={startNfc}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"
                >
                  <Nfc size={16} /> Aktifkan NFC & Tap Kartu
                </button>
              ) : (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  Browser ini tidak mendukung Web NFC (didukung Chrome Android). Gunakan mode simulasi
                  di bawah.
                </p>
              )}
              <button
                disabled={cardPhase === "processing" || busy}
                onClick={() => authorize()}
                className="w-full rounded-xl border border-zinc-300 py-2.5 text-sm font-semibold text-zinc-700 transition hover:border-emerald-500 hover:text-emerald-600 disabled:opacity-40"
              >
                Mode Simulasi Tap (tanpa NFC)
              </button>
            </div>
          </div>
        )}

        {/* QRIS */}
        {step === "qris" && (
          <div className="space-y-3">
            <div className="flex flex-col items-center rounded-2xl border border-zinc-200 bg-white px-4 py-4">
              <p className="text-[11px] font-bold tracking-widest text-zinc-400">QRIS — {settings.storeName.toUpperCase()}</p>
              <p className="mb-2 text-[10px] text-zinc-400">Standar QRIS (DANA Gapura)</p>
              {checking && !qrUrl ? (
                <div className="flex h-56 w-56 items-center justify-center">
                  <Loader2 size={28} className="animate-spin text-emerald-600" />
                </div>
              ) : qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrUrl} alt="QRIS" className="h-56 w-56 rounded-lg" />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center text-xs text-red-600">
                  Gagal membuat QR
                </div>
              )}
              <div className="mt-2 flex items-center gap-2">
                {qrisStatus === "paid" ? (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 size={13} /> LUNAS
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    <Clock size={13} /> MENUNGGU PEMBAYARAN
                  </span>
                )}
                {autoChecking && <Loader2 size={12} className="animate-spin text-zinc-400" />}
              </div>
            </div>

            {qrisError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{qrisError}</p>
            )}

            {redirectUrl && (
              <a
                href={redirectUrl}
                target="_blank"
                rel="noreferrer"
                className="block text-center text-xs font-semibold text-emerald-600 underline"
              >
                Buka halaman pembayaran Gapura
              </a>
            )}

            <button
              disabled={!refNo || checking || busy || qrisStatus === "paid"}
              onClick={() => refNo && void doCheck(refNo, false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"
            >
              <RefreshCw size={16} className={checking ? "animate-spin" : ""} />
              Cek Status Pembayaran
            </button>
            <p className="text-center text-[11px] text-zinc-400">
              {lastChecked ? `Terakhir dicek: ${lastChecked}` : "Status dicek otomatis tiap 5 detik"}
            </p>
            {demoMode && (
              <p className="rounded-lg bg-sky-50 px-3 py-2 text-[11px] leading-relaxed text-sky-700">
                Mode Demo aktif: pembayaran disimulasikan otomatis menjadi lunas ±15 detik setelah QR
                muncul. Untuk QRIS asli, isi konfigurasi DANA Gapura di halaman Pengaturan.
              </p>
            )}
          </div>
        )}

        {/* Overlay proses */}
        {busy && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white/90">
            <Loader2 size={28} className="animate-spin text-emerald-600" />
            <p className="text-sm font-semibold text-zinc-700">Menyimpan transaksi...</p>
          </div>
        )}
      </div>
    </div>
  );
}
