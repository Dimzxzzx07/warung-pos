"use client";

import { useEffect, useRef, useState } from "react";
import { ScanLine, X, ImagePlus, Loader2 } from "lucide-react";
import { Product } from "@/lib/types";
import { useStore } from "@/lib/store";
import { BarcodeScanner } from "./BarcodeScanner";
import { isValidBarcode } from "@/lib/barcode";
import { rupiah, fmtDate } from "@/lib/format";

interface Props {
  open: boolean;
  initial?: Product | null;
  presetBarcode?: string;
  onClose: () => void;
}

/** Modal tambah/ubah produk dengan scan barcode + upload foto. */
export function ProductFormModal({ open, initial, presetBarcode, onClose }: Props) {
  const { addProduct, updateProduct, barcodeExists } = useStore();

  const [barcode, setBarcode] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setBarcode(initial?.barcode ?? presetBarcode ?? "");
      setName(initial?.name ?? "");
      setPrice(initial ? String(initial.price) : "");
      setStock(initial ? String(initial.stock) : "");
      setDescription(initial?.description ?? "");
      setPhoto(initial?.photo ?? null);
      setErrors([]);
    }
  }, [open, initial, presetBarcode]);

  if (!open) return null;

  const handlePhoto = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Kompres: sisi terpanjang maksimal 480 px, JPEG kualitas 0.72
        const max = 480;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhoto(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    const errs: string[] = [];
    const code = barcode.trim();
    if (!code) errs.push("Barcode wajib diisi.");
    else if (!isValidBarcode(code)) errs.push("Barcode tidak valid — harus EAN-13/UPC/EAN-8 dengan checksum benar.");
    else if (barcodeExists(code, initial?.id)) errs.push("Barcode sudah dipakai produk lain.");
    if (!name.trim()) errs.push("Nama produk wajib diisi.");
    const priceN = Number(price);
    if (!price || Number.isNaN(priceN) || priceN <= 0) errs.push("Harga harus lebih dari 0.");
    const stockN = Number(stock);
    if (stock === "" || Number.isNaN(stockN) || stockN < 0) errs.push("Stok tidak boleh negatif.");

    setErrors(errs);
    if (errs.length) return;

    setSaving(true);
    try {
      const data = {
        barcode: code,
        name: name.trim(),
        price: priceN,
        stock: stockN,
        description: description.trim(),
        photo: photo ?? undefined,
      };
      if (initial) await updateProduct(initial.id, data);
      else await addProduct(data);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-900">
            {initial ? "Ubah Produk" : "Tambah Produk Baru"}
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {errors.length > 0 && (
          <div className="mb-3 space-y-1 rounded-lg bg-red-50 px-3 py-2">
            {errors.map((e, i) => (
              <p key={i} className="text-xs text-red-700">
                {e}
              </p>
            ))}
          </div>
        )}

        {/* Barcode */}
        <div className="mb-3">
          <label className="text-xs font-semibold text-zinc-600">
            Barcode (EAN-13 / UPC){initial ? "" : " — tanggal ditambahkan tercatat otomatis"}
          </label>
          <div className="mt-1 flex gap-2">
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
              placeholder="8998009090001"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm font-mono outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => setScanning(true)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-zinc-900 px-3 text-xs font-bold text-white hover:bg-zinc-800"
            >
              <ScanLine size={15} /> Scan
            </button>
          </div>
        </div>

        {/* Foto */}
        <div className="mb-3">
          <label className="text-xs font-semibold text-zinc-600">Foto Produk</label>
          <button
            onClick={() => fileRef.current?.click()}
            className="product-photo-bg mt-1 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-zinc-700"
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Foto produk" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-1 text-zinc-400">
                <ImagePlus size={22} />
                <span className="text-[11px]">Ketuk untuk pilih foto</span>
              </span>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePhoto(e.target.files?.[0])}
          />
        </div>

        {/* Nama */}
        <div className="mb-3">
          <label className="text-xs font-semibold text-zinc-600">Nama Produk</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Indomie Goreng"
            className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        {/* Harga + Stok */}
        <div className="mb-3 grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-zinc-600">Harga (Rp)</label>
            <div className="mt-1 flex items-center rounded-xl border border-zinc-300 px-3 focus-within:border-emerald-500">
              <span className="text-xs text-zinc-400">Rp</span>
              <input
                value={price ? Number(price).toLocaleString("id-ID") : ""}
                onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
                inputMode="numeric"
                placeholder="0"
                className="w-full bg-transparent px-2 py-2.5 text-sm font-semibold outline-none"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600">Stok</label>
            <input
              value={stock}
              onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Deskripsi */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-zinc-600">Deskripsi</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Keterangan singkat produk..."
            className="mt-1 w-full resize-none rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <p className="mb-4 text-[11px] text-zinc-400">
          {initial
            ? `Ditambahkan pada ${fmtDate(initial.createdAt)} · Terjual ${initial.sold}x`
            : `Produk baru akan tersimpan dengan tanggal hari ini · ${rupiah(Number(price) || 0)}`}
        </p>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-zinc-300 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            Batal
          </button>
          <button
            onClick={() => void save()}
            disabled={saving}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {initial ? "Simpan Perubahan" : "Simpan Produk"}
          </button>
        </div>

        <BarcodeScanner
          open={scanning}
          onClose={() => setScanning(false)}
          onResult={(code) => {
            setBarcode(code);
            setScanning(false);
          }}
          title="Scan Barcode Produk"
        />
      </div>
    </div>
  );
}
