"use client";

import { Package, Pencil, Trash2 } from "lucide-react";
import { Product } from "@/lib/types";
import { rupiah, fmtDate } from "@/lib/format";

interface Props {
  product: Product;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
}

/** Kartu produk dengan latar hitam polos yang elegan. */
export function ProductCard({ product, onEdit, onDelete }: Props) {
  const lowStock = product.stock <= 5;
  return (
    <div className="product-dark-card group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 shadow-lg transition-transform hover:-translate-y-0.5">
      {/* Foto di atas latar hitam polos */}
      <div className="product-photo-bg relative flex aspect-[4/3] items-center justify-center">
        {product.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.photo}
            alt={product.name}
            className="h-full w-full object-cover mix-blend-luminosity opacity-90 transition-opacity group-hover:opacity-100"
          />
        ) : (
          <Package size={44} className="text-zinc-600" />
        )}
        <span
          className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            lowStock ? "bg-red-500/90 text-white" : "bg-white/10 text-zinc-200 backdrop-blur"
          }`}
        >
          Stok {product.stock}
        </span>
        {product.photo && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <p className="line-clamp-2 text-sm font-bold leading-snug text-white">{product.name}</p>
        <p className="font-mono text-[10px] text-zinc-500">{product.barcode}</p>
        <p className="mt-0.5 text-base font-extrabold text-emerald-400">{rupiah(product.price)}</p>
        {product.description && (
          <p className="line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
            {product.description}
          </p>
        )}
        <p className="mt-auto pt-2 text-[10px] text-zinc-500">
          Ditambahkan {fmtDate(product.createdAt)} · Terjual {product.sold}x
        </p>
        <div className="mt-1.5 flex gap-2 border-t border-white/10 pt-2.5">
          <button
            onClick={() => onEdit(product)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/20"
          >
            <Pencil size={12} /> Ubah
          </button>
          <button
            onClick={() => onDelete(product)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-500/15 py-1.5 text-[11px] font-bold text-red-300 transition hover:bg-red-500/25"
          >
            <Trash2 size={12} /> Hapus
          </button>
        </div>
      </div>
    </div>
  );
}
