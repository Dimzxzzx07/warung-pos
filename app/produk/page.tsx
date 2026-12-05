"use client";

import { useEffect, useState } from "react";
import { PackagePlus, PackageSearch } from "lucide-react";
import { useStore } from "@/lib/store";
import { Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { ProductFormModal } from "@/components/ProductFormModal";

export default function ProdukPage() {
  const { products, deleteProduct } = useStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [presetBarcode, setPresetBarcode] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  // Baca ?barcode=... dari URL (dipindahkan dari Kasir saat barcode belum terdaftar)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("barcode");
    if (code) {
      setPresetBarcode(code);
      setEditing(null);
      setModalOpen(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const filtered = products
    .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.barcode.includes(search))
    .sort((a, b) => b.createdAt - a.createdAt);

  const openAdd = () => {
    setEditing(null);
    setPresetBarcode(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setPresetBarcode(null);
    setModalOpen(true);
  };

  const doDelete = () => {
    if (!confirmDelete) return;
    void deleteProduct(confirmDelete.id);
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Produk</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {products.length} produk terdaftar. Tambah produk dengan scan barcode, foto, harga,
            deskripsi, dan stok.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <PackagePlus size={17} /> Tambah Produk
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cari nama produk atau barcode..."
        className="w-full rounded-xl border border-zinc-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
      />

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center">
          <PackageSearch size={40} className="text-zinc-300" />
          <p className="text-sm font-semibold text-zinc-600">
            {products.length === 0 ? "Belum ada produk" : "Tidak ada produk yang cocok"}
          </p>
          <p className="max-w-xs text-xs text-zinc-400">
            {products.length === 0
              ? "Tambahkan produk pertama Anda: scan barcode-nya, isi foto, harga, deskripsi, dan stok."
              : "Coba kata kunci lain, misalnya nama produk atau nomor barcode."}
          </p>
          {products.length === 0 && (
            <button
              onClick={openAdd}
              className="mt-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Tambah Produk Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onEdit={openEdit} onDelete={setConfirmDelete} />
          ))}
        </div>
      )}

      {/* Modal tambah/ubah */}
      <ProductFormModal
        open={modalOpen}
        initial={editing}
        presetBarcode={presetBarcode ?? undefined}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setPresetBarcode(null);
        }}
      />

      {/* Konfirmasi hapus */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-bold text-zinc-900">Hapus produk?</h3>
            <p className="mt-1 text-sm text-zinc-500">
              &quot;{confirmDelete.name}&quot; akan dihapus dari daftar. Riwayat transaksi lama tidak
              berubah.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 rounded-xl border border-zinc-300 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                Batal
              </button>
              <button
                onClick={doDelete}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
