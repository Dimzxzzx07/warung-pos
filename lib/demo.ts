import { Product, Transaction, PaymentMethod } from "./types";
import { ean13From12 } from "./barcode";

interface DemoDef {
  name: string;
  price: number;
  stock: number;
  desc: string;
}

const DEMO_PRODUCTS: DemoDef[] = [
  { name: "Indomie Goreng", price: 3500, stock: 120, desc: "Mie instan goreng 85 g" },
  { name: "Aqua 600ml", price: 4000, stock: 90, desc: "Air mineral botol 600 ml" },
  { name: "Kopi Kapal Api 65g", price: 8000, stock: 40, desc: "Kopi bubuk premium 65 g" },
  { name: "Teh Pucuk Harum 350ml", price: 4000, stock: 75, desc: "Teh kemasan 350 ml" },
  { name: "Chitato 68g", price: 12000, stock: 25, desc: "Snack kentang 68 g" },
  { name: "Sabun Lifebuoy", price: 5500, stock: 30, desc: "Sabun batang antibakteri" },
  { name: "Minyak Goreng 1L", price: 17500, stock: 20, desc: "Minyak kelapa sawit 1 L" },
  { name: "Beras Pandan Wangi 5kg", price: 72000, stock: 8, desc: "Beras premium 5 kg" },
  { name: "Gula Pasir 1kg", price: 16000, stock: 15, desc: "Gula pasir kristal 1 kg" },
  { name: "Telur Ayam 1kg", price: 28000, stock: 12, desc: "Telur ayam segar 1 kg" },
];

function weightedMethod(): PaymentMethod {
  const r = Math.random();
  if (r < 0.4) return "cash";
  if (r < 0.75) return "qris";
  if (r < 0.9) return "debit";
  return "kredit";
}

export function buildDemoData(now = Date.now()): {
  products: Product[];
  transactions: Transaction[];
  seq: number;
} {
  const products: Product[] = DEMO_PRODUCTS.map((d, i) => ({
    id: `demo-p${i + 1}`,
    barcode: ean13From12("8998866500" + String(i + 1).padStart(2, "0")),
    name: d.name,
    price: d.price,
    description: d.desc,
    stock: d.stock,
    sold: 0,
    createdAt: now - 40 * 86400000 + i * 3600000,
  }));

  const drafts: Omit<Transaction, "no">[] = [];
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const count = 3 + Math.floor(Math.random() * 7); // 3-9 transaksi per hari
    for (let c = 0; c < count; c++) {
      const base = now - daysAgo * 86400000;
      const hour = 7 + Math.floor(Math.random() * 14); // 07:00-20:59
      const minute = Math.floor(Math.random() * 60);
      const paidAt = new Date(base).setHours(hour, minute, 0, 0);
      if (paidAt > now) continue;

      const itemCount = 1 + Math.floor(Math.random() * 4); // 1-4 jenis
      const chosen = [...products].sort(() => Math.random() - 0.5).slice(0, itemCount);
      const items = chosen.map((p) => ({
        productId: p.id,
        barcode: p.barcode,
        name: p.name,
        price: p.price,
        qty: 1 + Math.floor(Math.random() * 3),
      }));
      const total = items.reduce((s, it) => s + it.price * it.qty, 0);
      const method = weightedMethod();
      const cashReceived = method === "cash" ? Math.ceil(total / 5000) * 5000 : undefined;
      drafts.push({
        id: `demo-t-${daysAgo}-${c}`,
        items,
        total,
        method,
        status: "paid",
        paidAt,
        cashReceived,
        change: cashReceived !== undefined ? cashReceived - total : undefined,
        referenceNo:
          method === "qris" ? `DEMO${Math.random().toString(36).slice(2, 10).toUpperCase()}` : undefined,
        authCode:
          method === "debit" || method === "kredit"
            ? String(Math.floor(100000 + Math.random() * 900000))
            : undefined,
      });
    }
  }

  drafts.sort((a, b) => a.paidAt - b.paidAt);
  const transactions: Transaction[] = drafts.map((d, i) => ({ ...d, no: i + 1 }));

  // Hitung terjual per produk
  for (const t of transactions) {
    for (const item of t.items) {
      const p = products.find((x) => x.id === item.productId);
      if (p) p.sold += item.qty;
    }
  }

  return { products, transactions, seq: transactions.length };
}
