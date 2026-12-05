import { Settings } from "./types";

export const KEYS = {
  products: "warung:products",
  transactions: "warung:transactions",
  settings: "warung:settings",
  seq: "warung:seq",
} as const;

export const DEFAULT_SETTINGS: Settings = {
  storeName: "WarungKu",
  address: "Jl. Merdeka No. 1, Jakarta",
  phone: "",
  footerNote: "Terima kasih telah berbelanja!",
  paperWidth: 32,
  gateway: {
    mode: "demo",
    baseUrl: "",
    merchantId: "",
  },
};

export function newId(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
