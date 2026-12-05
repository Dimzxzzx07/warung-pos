"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { get, set, del } from "idb-keyval";
import { Product, Transaction, Settings, PaymentMethod, TxItem } from "./types";
import { KEYS, DEFAULT_SETTINGS, newId } from "./db";
import { buildDemoData } from "./demo";
import { dayKeyOf } from "./format";

interface StoreContextValue {
  ready: boolean;
  products: Product[];
  transactions: Transaction[];
  settings: Settings;

  addProduct: (p: Omit<Product, "id" | "createdAt" | "sold">) => Promise<Product>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  getProductByBarcode: (code: string) => Product | undefined;
  barcodeExists: (code: string, ignoreId?: string) => boolean;

  checkout: (
    items: TxItem[],
    method: PaymentMethod,
    meta?: {
      cashReceived?: number;
      change?: number;
      referenceNo?: string;
      authCode?: string;
      nfcTagId?: string;
    }
  ) => Promise<Transaction>;

  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  loadDemoData: () => Promise<void>;
  resetAll: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [p, t, s] = await Promise.all([
          get<Product[]>(KEYS.products),
          get<Transaction[]>(KEYS.transactions),
          get<Settings>(KEYS.settings),
        ]);
        if (!alive) return;
        setProducts(p ?? []);
        setTransactions(t ?? []);
        setSettings({ ...DEFAULT_SETTINGS, ...(s ?? {}), gateway: { ...DEFAULT_SETTINGS.gateway, ...(s?.gateway ?? {}) } });
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const addProduct = useCallback(
    async (p: Omit<Product, "id" | "createdAt" | "sold">) => {
      const product: Product = {
        ...p,
        id: newId("p"),
        createdAt: Date.now(),
        sold: 0,
      };
      setProducts((prev) => {
        const next = [product, ...prev];
        void set(KEYS.products, next);
        return next;
      });
      return product;
    },
    []
  );

  const updateProduct = useCallback(async (id: string, patch: Partial<Product>) => {
    setProducts((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch } : p));
      void set(KEYS.products, next);
      return next;
    });
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      void set(KEYS.products, next);
      return next;
    });
  }, []);

  const getProductByBarcode = useCallback(
    (code: string) => {
      const c = code.trim();
      // Scanner kadang membaca UPC-A sebagai EAN-13 dengan leading 0
      const alt = c.length === 13 && c.startsWith("0") ? c.slice(1) : c.length === 12 ? "0" + c : c;
      return (
        products.find((p) => p.barcode === c) || products.find((p) => p.barcode === alt)
      );
    },
    [products]
  );

  const barcodeExists = useCallback(
    (code: string, ignoreId?: string) => {
      const c = code.trim();
      return products.some((p) => p.barcode === c && p.id !== ignoreId);
    },
    [products]
  );

  const checkout = useCallback(
    async (
      items: TxItem[],
      method: PaymentMethod,
      meta?: {
        cashReceived?: number;
        change?: number;
        referenceNo?: string;
        authCode?: string;
        nfcTagId?: string;
      }
    ) => {
      const total = items.reduce((s, it) => s + it.price * it.qty, 0);
      const now = Date.now();

      // Nomor struk berurutan: mulai 1 tiap tahun, berlanjut dari transaksi terakhir
      let seq = (await get<number>(KEYS.seq)) ?? 0;
      seq += 1;
      const tx: Transaction = {
        id: newId("t"),
        no: seq,
        items,
        total,
        method,
        status: "paid",
        paidAt: now,
        ...meta,
      };

      setTransactions((prev) => {
        const next = [...prev, tx];
        void set(KEYS.transactions, next);
        return next;
      });
      setProducts((prev) => {
        const next = prev.map((p) => {
          const soldQty = items.filter((it) => it.productId === p.id).reduce((s, it) => s + it.qty, 0);
          return soldQty > 0
            ? { ...p, stock: Math.max(0, p.stock - soldQty), sold: p.sold + soldQty }
            : p;
        });
        void set(KEYS.products, next);
        return next;
      });
      void set(KEYS.seq, seq);

      // Bersihkan status demo QRIS yang sudah selesai (housekeeping ringan)
      if (meta?.referenceNo?.startsWith("WNG")) {
        void del(`warung:demoqris:${meta.referenceNo}`);
      }
      return tx;
    },
    []
  );

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch, gateway: { ...prev.gateway, ...(patch.gateway ?? {}) } };
      void set(KEYS.settings, next);
      return next;
    });
  }, []);

  const loadDemoData = useCallback(async () => {
    const { products: dp, transactions: dt, seq } = buildDemoData();
    setProducts(dp);
    setTransactions(dt);
    setSettings((prev) => {
      const next = { ...prev };
      void set(KEYS.settings, next);
      return next;
    });
    await set(KEYS.products, dp);
    await set(KEYS.transactions, dt);
    await set(KEYS.seq, seq);
  }, []);

  const resetAll = useCallback(async () => {
    setProducts([]);
    setTransactions([]);
    setSettings(DEFAULT_SETTINGS);
    await set(KEYS.products, []);
    await set(KEYS.transactions, []);
    await set(KEYS.seq, 0);
    await set(KEYS.settings, DEFAULT_SETTINGS);
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      ready,
      products,
      transactions,
      settings,
      addProduct,
      updateProduct,
      deleteProduct,
      getProductByBarcode,
      barcodeExists,
      checkout,
      updateSettings,
      loadDemoData,
      resetAll,
    }),
    [
      ready,
      products,
      transactions,
      settings,
      addProduct,
      updateProduct,
      deleteProduct,
      getProductByBarcode,
      barcodeExists,
      checkout,
      updateSettings,
      loadDemoData,
      resetAll,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore harus dipakai di dalam StoreProvider");
  return ctx;
}

/** Pisahkan transaksi per hari untuk daftar riwayat. */
export function groupByDay(transactions: Transaction[]): { day: string; label: string; txs: Transaction[] }[] {
  const map = new Map<string, Transaction[]>();
  for (const t of [...transactions].sort((a, b) => b.paidAt - a.paidAt)) {
    const k = dayKeyOf(t.paidAt);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  const today = dayKeyOf(Date.now());
  const yesterday = dayKeyOf(Date.now() - 86400000);
  return Array.from(map.entries()).map(([k, txs]) => ({
    day: k,
    label: k === today ? "Hari Ini" : k === yesterday ? "Kemarin" : new Date(txs[0].paidAt).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    txs,
  }));
}
