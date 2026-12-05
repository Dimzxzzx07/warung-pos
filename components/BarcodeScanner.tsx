"use client";

import { useEffect, useRef, useState } from "react";
import { X, Camera } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  open: boolean;
  onClose: () => void;
  onResult: (code: string) => void;
  title?: string;
}

/**
 * Pemindai barcode kamera (EAN-13, UPC-A/E, EAN-8, Code 128/39, QR)
 * memakai html5-qrcode. Butuh HTTPS dan izin kamera.
 */
export function BarcodeScanner({ open, onClose, onResult, title = "Scan Barcode" }: Props) {
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<any>(null);
  const handledRef = useRef(false);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;

  useEffect(() => {
    if (!open) return;
    handledRef.current = false;
    setError(null);
    let alive = true;

    (async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        await new Promise((r) => setTimeout(r, 60)); // tunggu node DOM siap
        if (!alive) return;
        const scanner = new Html5Qrcode("scanner-region", {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          verbose: false,
        });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 260, height: 150 } },
          (decodedText: string) => {
            if (handledRef.current) return;
            handledRef.current = true;
            resultRef.current(decodedText.trim());
          },
          () => {
            /* error per-frame diabaikan */
          }
        );
      } catch (err: any) {
        if (!alive) return;
        const msg = String(err?.message ?? err ?? "");
        console.error("Scanner error:", err);
        if (/permission|denied|notallowed/i.test(msg)) {
          setError(
            "Izin kamera ditolak. Aktifkan izin kamera di browser, lalu buka scan lagi."
          );
        } else {
          setError(
            "Kamera tidak dapat diakses. Pastikan halaman dibuka lewat HTTPS (atau localhost) dan browser mendukung kamera. Masukkan barcode manual jika perlu."
          );
        }
      }
    })();

    return () => {
      alive = false;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        scanner
          .stop()
          .then(() => scanner.clear?.())
          .catch(() => {});
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera size={18} className="text-emerald-600" />
            <h3 className="text-sm font-bold text-zinc-900">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Tutup scanner"
          >
            <X size={18} />
          </button>
        </div>

        <div
          id="scanner-region"
          className="min-h-[220px] w-full overflow-hidden rounded-xl bg-zinc-950"
        />

        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700">
            {error}
          </p>
        ) : (
          <p className="mt-3 text-center text-xs text-zinc-500">
            Dekatkan barcode ke kamera. Mendukung EAN-13, UPC, EAN-8, dan Code 128.
          </p>
        )}
      </div>
    </div>
  );
}
