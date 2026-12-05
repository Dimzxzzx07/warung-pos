/**
 * Cetak struk ke printer thermal mini via Web Bluetooth (Bluetooth LE).
 * Mengirim perintah ESC/POS — didukung mayoritas printer mini bluetooth
 * (service GATT umum: 0x18F0 / 0xFF00 / 0xFFE0, dsb).
 *
 * Catatan: Web Bluetooth hanya jalan di browser berbasis Chromium (Chrome/Edge)
 * pada HTTPS dan butuh gestur pengguna (tombol klik).
 */
import { Transaction, Settings } from "./types";
import { buildReceipt, ReceiptData } from "./receipt";

/* eslint-disable @typescript-eslint/no-explicit-any */

const OPTIONAL_SERVICES: (string | number)[] = [
  0x18f0,
  0xff00,
  0xffe0,
  0xfee7,
  0xff02,
  "000018f0-0000-1000-8000-00805f9b34fb",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455", // UART-like (HM-10 dll)
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "0000ffff-0000-1000-8000-00805f9b34fb",
];

export function bluetoothSupported(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

async function findWritableCharacteristic(device: any): Promise<any> {
  const server = await (device.gatt as any).connect();
  const services: any[] = await server.getPrimaryServices();
  for (const service of services) {
    const chars: any[] = await service.getCharacteristics();
    const writable = chars.find(
      (c) => c.properties?.write || c.properties?.writeWithoutResponse
    );
    if (writable) return writable;
  }
  throw new Error(
    "Perangkat terhubung, tapi tidak ditemukan karakteristik yang bisa ditulis. Pastikan perangkat adalah printer thermal."
  );
}

/** Uji koneksi: minta perangkat + cari karakteristik tulis, lalu putuskan. */
export async function testBluetoothPrinter(): Promise<string> {
  if (!bluetoothSupported()) {
    throw new Error(
      "Browser ini tidak mendukung Web Bluetooth. Gunakan Chrome/Edge (Android/PC) melalui HTTPS."
    );
  }
  const bt = (navigator as any).bluetooth;
  const device = await bt.requestDevice({
    acceptAllDevices: true,
    optionalServices: OPTIONAL_SERVICES,
  });
  const characteristic = await findWritableCharacteristic(device);
  try {
    device.gatt?.disconnect();
  } catch {
    /* abaikan */
  }
  return `Terhubung ke "${device.name || "Perangkat tanpa nama"}" (characteristic OK${
    characteristic ? "" : ""
  })`;
}

/** Cetak struk dalam bentuk ESC/POS ke printer bluetooth yang dipilih pengguna. */
export async function printReceiptEscPos(tx: Transaction, settings: Settings): Promise<void> {
  if (!bluetoothSupported()) {
    throw new Error(
      "Browser ini tidak mendukung Web Bluetooth. Gunakan Chrome/Edge (Android/PC) melalui HTTPS."
    );
  }

  const width = settings.paperWidth || 32;
  const r: ReceiptData = buildReceipt(tx, settings, width);

  // Susun byte ESC/POS
  const bytes: number[] = [];
  const push = (...n: number[]) => bytes.push(...n);
  const enc = new TextEncoder();
  const str = (s: string) => bytes.push(...Array.from(enc.encode(s + "\n")));

  push(0x1b, 0x40); // ESC @ — init
  push(0x1b, 0x74, 0x00); // codepage default

  // Header: tengah, nama toko bold
  push(0x1b, 0x61, 0x01);
  push(0x1b, 0x45, 0x01);
  str(r.header[0]);
  push(0x1b, 0x45, 0x00);
  for (const l of r.header.slice(1)) str(l);
  push(0x1b, 0x61, 0x00); // kembali ke kiri

  str("-".repeat(width));
  for (const l of r.meta) str(l);
  str("-".repeat(width));

  for (const item of r.items) {
    str(item.left);
    push(0x1b, 0x61, 0x02); // align right
    str(item.amount);
    push(0x1b, 0x61, 0x00);
  }

  str("-".repeat(width));

  // TOTAL dll: bold + ukuran besar, rata kanan
  push(0x1b, 0x45, 0x01);
  push(0x1d, 0x21, 0x11); // GS ! 0x11 — double width & height
  push(0x1b, 0x61, 0x02);
  str(r.total);
  if (r.cash) str(r.cash);
  if (r.change) str(r.change);
  push(0x1d, 0x21, 0x00);
  push(0x1b, 0x45, 0x00);
  push(0x1b, 0x61, 0x00);

  for (const l of r.extra) str(l);
  str("-".repeat(width));
  push(0x1b, 0x61, 0x01);
  for (const l of r.footer) str(l);
  push(0x1b, 0x61, 0x00);

  // Feed + potong kertas
  push(0x1b, 0x64, 0x04); // ESC d 4
  push(0x1d, 0x56, 0x42, 0x00); // GS V 66 0 — partial cut

  // Pilih perangkat
  const bt = (navigator as any).bluetooth;
  const device = await bt.requestDevice({
    acceptAllDevices: true,
    optionalServices: OPTIONAL_SERVICES,
  });

  const characteristic = await findWritableCharacteristic(device);

  // Kirim per potongan (printer LE umumnya menerima <= 512 byte/paket)
  const data = new Uint8Array(bytes);
  const CHUNK = 180;
  for (let i = 0; i < data.length; i += CHUNK) {
    const part = data.slice(i, i + CHUNK);
    if (characteristic.properties?.write) {
      await characteristic.writeValue(part);
    } else {
      await characteristic.writeValueWithoutResponse(part);
    }
    await new Promise((res) => setTimeout(res, 30));
  }

  await new Promise((res) => setTimeout(res, 300));
  try {
    device.gatt?.disconnect();
  } catch {
    /* abaikan */
  }
}
