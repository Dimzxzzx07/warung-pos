import { Transaction, Settings, METHOD_SHORT } from "./types";
import { fmtDateTime, rupiah } from "./format";

export function receiptNo(no: number): string {
  return `#${String(no).padStart(4, "0")}`;
}

export interface ReceiptData {
  /** Tampil di tengah: nama toko, alamat, telepon */
  header: string[];
  /** Tampil di kiri: nomor, tanggal, metode */
  meta: string[];
  items: { left: string; amount: string }[];
  total: string;
  cash?: string;
  change?: string;
  /** Baris tambahan: ref QRIS / kode otorisasi kartu */
  extra: string[];
  /** Catatan penutup */
  footer: string[];
}

function wrap(s: string, w: number): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const rows: string[] = [];
  let cur = "";
  for (const word of words) {
    if ((cur + " " + word).trim().length <= w) {
      cur = (cur + " " + word).trim();
    } else {
      if (cur) rows.push(cur);
      cur = word.slice(0, w);
    }
  }
  if (cur) rows.push(cur);
  return rows.length ? rows : [""];
}

export function buildReceipt(tx: Transaction, settings: Settings, width = 32): ReceiptData {
  const header: string[] = [settings.storeName.toUpperCase()];
  header.push(...wrap(settings.address, width));
  if (settings.phone) header.push(`Telp: ${settings.phone}`);

  const meta = [
    `No  : ${receiptNo(tx.no)}`,
    `Tgl : ${fmtDateTime(tx.paidAt)}`,
    `Met : ${METHOD_SHORT[tx.method]}${tx.referenceNo && tx.method === "qris" ? "" : ""}`,
  ];

  const items = tx.items.map((item) => {
    const left = wrap(`${item.qty}x ${item.name}`, width)[0] ?? item.name;
    return { left, amount: rupiah(item.price * item.qty) };
  });

  const extra: string[] = [];
  if (tx.method === "qris" && tx.referenceNo) extra.push(`Ref: ${tx.referenceNo}`);
  if ((tx.method === "debit" || tx.method === "kredit") && tx.authCode) {
    extra.push(`Auth: ${tx.authCode}`);
  }

  return {
    header,
    meta,
    items,
    total: `TOTAL ${rupiah(tx.total)}`,
    cash:
      tx.method === "cash" && typeof tx.cashReceived === "number"
        ? `TUNAI ${rupiah(tx.cashReceived)}`
        : undefined,
    change:
      tx.method === "cash" && typeof tx.cashReceived === "number"
        ? `KEMBALI ${rupiah(tx.change ?? 0)}`
        : undefined,
    extra,
    footer: wrap(settings.footerNote || "Terima kasih!", width),
  };
}

/** Struktur struk diubah menjadi baris teks datar (untuk berbagi teks). */
export function buildReceiptLines(tx: Transaction, settings: Settings, width = 32): string[] {
  const r = buildReceipt(tx, settings, width);
  const lines: string[] = [...r.header, "-".repeat(width), ...r.meta, "-".repeat(width)];
  for (const item of r.items) {
    lines.push(item.left);
    lines.push(item.amount.padStart(width));
  }
  lines.push("-".repeat(width));
  lines.push(r.total.padStart(width));
  if (r.cash) lines.push(r.cash.padStart(width));
  if (r.change) lines.push(r.change.padStart(width));
  lines.push(...r.extra);
  lines.push("-".repeat(width));
  lines.push(...r.footer);
  return lines;
}
