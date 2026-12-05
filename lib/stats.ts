import { Transaction, Product, PaymentMethod } from "./types";
import { dayKeyOf, startOfDay, startOfToday } from "./format";

export interface IncomeStats {
  totalIncome: number;
  todayIncome: number;
  todayCount: number;
  totalCount: number;
  avgDaily: number;
  dayCount: number;
}

export function incomeStats(txs: Transaction[]): IncomeStats {
  const paid = txs.filter((t) => t.status === "paid");
  const totalIncome = paid.reduce((s, t) => s + t.total, 0);
  const today = dayKeyOf(Date.now());
  const todays = paid.filter((t) => dayKeyOf(t.paidAt) === today);
  const todayIncome = todays.reduce((s, t) => s + t.total, 0);

  let dayCount = 0;
  if (paid.length) {
    const first = paid.reduce((m, t) => Math.min(m, t.paidAt), Infinity);
    dayCount = Math.max(1, Math.round((startOfToday() - startOfDay(first)) / 86400000) + 1);
  }

  return {
    totalIncome,
    todayIncome,
    todayCount: todays.length,
    totalCount: paid.length,
    avgDaily: dayCount ? totalIncome / dayCount : 0,
    dayCount,
  };
}

/** Pendapatan per hari untuk N hari terakhir. */
export function lastNDaysSeries(
  txs: Transaction[],
  n: number
): { labels: string[]; values: number[] } {
  const paid = txs.filter((t) => t.status === "paid");
  const map = new Map<string, number>();
  for (const t of paid) {
    const k = dayKeyOf(t.paidAt);
    map.set(k, (map.get(k) ?? 0) + t.total);
  }
  const labels: string[] = [];
  const values: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const ts = Date.now() - i * 86400000;
    const k = dayKeyOf(ts);
    labels.push(new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "short" }));
    values.push(map.get(k) ?? 0);
  }
  return { labels, values };
}

/** Pendapatan kumulatif (untuk chart area). */
export function cumulativeSeries(
  txs: Transaction[],
  n: number
): { labels: string[]; values: number[] } {
  const base = lastNDaysSeries(txs, n);
  let acc = 0;
  return { labels: base.labels, values: base.values.map((v) => (acc += v)) };
}

/** Porsi pendapatan per metode pembayaran. */
export function methodShare(txs: Transaction[]): { labels: string[]; values: number[] } {
  const m: Record<PaymentMethod, number> = { cash: 0, debit: 0, kredit: 0, qris: 0 };
  for (const t of txs.filter((x) => x.status === "paid")) m[t.method] += t.total;
  return { labels: ["Cash", "Debit", "Kredit", "QRIS"], values: [m.cash, m.debit, m.kredit, m.qris] };
}

export interface ProductStat {
  name: string;
  revenue: number;
  qty: number;
}

/** Pendapatan & jumlah terjual per produk, urut terbesar. */
export function productStats(txs: Transaction[], products: Product[]): ProductStat[] {
  const revenue = new Map<string, number>();
  const qty = new Map<string, number>();
  for (const t of txs.filter((x) => x.status === "paid")) {
    for (const item of t.items) {
      revenue.set(item.productId, (revenue.get(item.productId) ?? 0) + item.price * item.qty);
      qty.set(item.productId, (qty.get(item.productId) ?? 0) + item.qty);
    }
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  const stats: ProductStat[] = [];
  for (const [id, rev] of revenue) {
    stats.push({
      name: byId.get(id)?.name ?? "Produk lama",
      revenue: rev,
      qty: qty.get(id) ?? 0,
    });
  }
  return stats.sort((a, b) => b.revenue - a.revenue);
}

/** Data scatter: jam (0-23) vs nominal transaksi. */
export function scatterByHour(txs: Transaction[]): { x: number; y: number }[] {
  return txs
    .filter((t) => t.status === "paid")
    .map((t) => ({ x: new Date(t.paidAt).getHours(), y: t.total }));
}

/** Produk dengan stok di bawah / sama dengan ambang batas. */
export function lowStock(products: Product[], threshold = 5): Product[] {
  return products
    .filter((p) => p.stock <= threshold)
    .sort((a, b) => a.stock - b.stock);
}
