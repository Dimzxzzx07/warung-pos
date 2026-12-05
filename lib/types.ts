export type PaymentMethod = "cash" | "debit" | "kredit" | "qris";

export interface Product {
  id: string;
  barcode: string;
  name: string;
  price: number;
  description: string;
  photo?: string;
  stock: number;
  sold: number;
  createdAt: number;
}

export interface TxItem {
  productId: string;
  barcode: string;
  name: string;
  price: number;
  qty: number;
}

export interface CartEntry extends TxItem {
  stock: number;
}

export interface Transaction {
  id: string;
  no: number;
  items: TxItem[];
  total: number;
  method: PaymentMethod;
  status: "paid" | "pending" | "failed";
  paidAt: number;
  cashReceived?: number;
  change?: number;
  referenceNo?: string;
  authCode?: string;
  nfcTagId?: string;
}

export interface GatewaySettings {
  mode: "demo" | "production";
  baseUrl: string;
  merchantId: string;
}

export interface Settings {
  storeName: string;
  address: string;
  phone: string;
  footerNote: string;
  paperWidth: 32 | 48;
  gateway: GatewaySettings;
}

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash / Tunai",
  debit: "Kartu Debit (NFC)",
  kredit: "Kartu Kredit (NFC)",
  qris: "QRIS (DANA Gapura)",
};

export const METHOD_SHORT: Record<PaymentMethod, string> = {
  cash: "CASH",
  debit: "DEBIT",
  kredit: "KREDIT",
  qris: "QRIS",
};
