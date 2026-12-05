/**
 * Adapter payment gateway DANA Gapura.
 *
 * - Mode "demo": seluruh alur berjalan lokal. QRIS dibuat dengan payload
 *   berformat QRIS asli (lihat lib/qris.ts) dan status pembayaran disimulasikan
 *   otomatis menjadi "paid" beberapa detik setelah QR dibuat.
 *
 * - Mode "production": aplikasi memanggil proxy/backend milik merchant
 *   (baseUrl) yang membungkus DANA Gapura SDK — karena autentikasi Gapura
 *   memakai RSA private key yang TIDAK BOLEH berada di browser.
 *   Kontrak endpoint yang diharapkan:
 *
 *   POST {baseUrl}/create-order
 *     body: { partnerReferenceNo, merchantId, amount: { value, currency } }
 *     resp: { referenceNo?, qrString?, webRedirectUrl? }
 *
 *   POST {baseUrl}/query-payment
 *     body: { partnerReferenceNo, merchantId }
 *     resp: { status: "paid" | "pending" | "failed" | "expired", referenceNo? }
 *
 * (Mengikuti Create Order API & Query Payment API DANA Gapura:
 *  partnerReferenceNo = ID transaksi sisi merchant, referenceNo = ID sisi DANA.)
 */
import { Settings } from "./types";
import { buildQrisPayload } from "./qris";

export type GapuraStatus = "pending" | "paid" | "failed" | "expired";

export interface CreateOrderResult {
  referenceNo: string;
  partnerReferenceNo: string;
  qrString?: string;
  webRedirectUrl?: string;
  demo: boolean;
  createdAt: number;
}

export interface QueryPaymentResult {
  status: GapuraStatus;
  referenceNo?: string;
}

export function newPartnerReferenceNo(): string {
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `WNG${Date.now()}${rnd}`;
}

const DEMO_PAID_AFTER_MS = 15000;

async function demoOrderCreatedAt(ref: string): Promise<number> {
  const { get, set } = await import("idb-keyval");
  const key = `warung:demoqris:${ref}`;
  let created = await get<number>(key);
  if (!created) {
    created = Date.now();
    await set(key, created);
  }
  return created;
}

function baseUrlOf(settings: Settings): string | null {
  if (settings.gateway.mode !== "production") return null;
  const url = settings.gateway.baseUrl.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export async function gapuraCreateOrder(
  settings: Settings,
  amount: number,
  partnerReferenceNo: string
): Promise<CreateOrderResult> {
  const base = baseUrlOf(settings);
  if (base) {
    const res = await fetch(`${base}/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerReferenceNo,
        merchantId: settings.gateway.merchantId,
        amount: { value: Math.round(amount), currency: "IDR" },
      }),
    });
    if (!res.ok) throw new Error(`Gateway error: HTTP ${res.status}`);
    const data = await res.json();
    return {
      referenceNo: data.referenceNo ?? partnerReferenceNo,
      partnerReferenceNo,
      qrString: data.qrString,
      webRedirectUrl: data.webRedirectUrl,
      demo: false,
      createdAt: Date.now(),
    };
  }

  // Mode demo: QR berformat QRIS dengan identitas merchant demo
  const qrString = buildQrisPayload({
    merchantName: settings.storeName || "WARUNGKU",
    merchantCity: "JAKARTA",
    pan: "9360000990000001",
    merchantId: settings.gateway.merchantId || "ID102WARUNGDEMO",
    amount,
    reference: partnerReferenceNo,
  });
  await demoOrderCreatedAt(partnerReferenceNo);
  return {
    referenceNo: `DEMO${partnerReferenceNo.slice(-8)}`,
    partnerReferenceNo,
    qrString,
    demo: true,
    createdAt: Date.now(),
  };
}

export async function gapuraQueryPayment(
  settings: Settings,
  partnerReferenceNo: string
): Promise<QueryPaymentResult> {
  const base = baseUrlOf(settings);
  if (base) {
    const res = await fetch(`${base}/query-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerReferenceNo,
        merchantId: settings.gateway.merchantId,
      }),
    });
    if (!res.ok) throw new Error(`Gateway error: HTTP ${res.status}`);
    const data = await res.json();
    const allowed: GapuraStatus[] = ["paid", "pending", "failed", "expired"];
    const status: GapuraStatus = allowed.includes(data.status) ? data.status : "pending";
    return { status, referenceNo: data.referenceNo };
  }

  // Mode demo: status otomatis menjadi "paid" DEMO_PAID_AFTER_MS setelah QR dibuat
  const created = await demoOrderCreatedAt(partnerReferenceNo);
  const status: GapuraStatus = Date.now() - created >= DEMO_PAID_AFTER_MS ? "paid" : "pending";
  return { status, referenceNo: `DEMO${partnerReferenceNo.slice(-8)}` };
}
