"use client";

import { useEffect, useState } from "react";
import {
  Store,
  Bluetooth,
  CreditCard,
  Database,
  Trash2,
  Loader2,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { Settings as SettingsType } from "@/lib/types";
import { printReceiptEscPos, testBluetoothPrinter, bluetoothSupported } from "@/lib/printer";

export default function PengaturanPage() {
  const { settings, updateSettings, loadDemoData, resetAll, ready } = useStore();

  const [form, setForm] = useState<SettingsType>(settings);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [printerMsg, setPrinterMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dataMsg, setDataMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (ready) setForm(settings);
  }, [settings, ready]);

  const set = (patch: Partial<SettingsType>) => setForm((f) => ({ ...f, ...patch }));

  const saveStore = async () => {
    setBusy("store");
    await updateSettings(form);
    setBusy(null);
    setSavedMsg("Pengaturan toko tersimpan.");
    setTimeout(() => setSavedMsg(null), 2500);
  };

  const saveGateway = async () => {
    setBusy("gateway");
    await updateSettings({ gateway: form.gateway });
    setBusy(null);
    setDataMsg({ ok: true, text: "Konfigurasi payment gateway tersimpan." });
  };

  const handleTestPrinter = async () => {
    setBusy("printer");
    setPrinterMsg(null);
    try {
      const info = await testBluetoothPrinter();
      setPrinterMsg({ ok: true, text: info + " Klik Cetak Struk setelah transaksi untuk mencetak." });
    } catch (e: unknown) {
      const text = e instanceof Error ? e.message : String(e);
      setPrinterMsg({ ok: false, text });
    } finally {
      setBusy(null);
    }
  };

  const handleDemo = async () => {
    if (!confirm("Isi data contoh? Produk & transaksi yang ada akan DIGANTI dengan data demo (30 hari penjualan).")) return;
    setBusy("demo");
    await loadDemoData();
    setBusy(null);
    setDataMsg({ ok: true, text: "Data contoh dimuat: 10 produk + 30 hari transaksi. Lihat Dashboard, Kasir, dan Laporan." });
  };

  const handleReset = async () => {
    if (!confirm("HAPUS SEMUA DATA? Produk, transaksi, dan pengaturan akan dikosongkan. Tindakan ini tidak bisa dibatalkan.")) return;
    setBusy("reset");
    await resetAll();
    setBusy(null);
    setDataMsg({ ok: true, text: "Semua data telah dihapus." });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Pengaturan</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Identitas toko (muncul di struk), printer Bluetooth, payment gateway, dan data aplikasi.
        </p>
      </div>

      {/* Info toko */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <Store size={16} className="text-emerald-600" /> Identitas Toko & Struk
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-zinc-600">Nama Warung</label>
            <input
              value={form.storeName}
              onChange={(e) => set({ storeName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600">Nomor Telepon (opsional)</label>
            <input
              value={form.phone}
              onChange={(e) => set({ phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-zinc-600">Alamat</label>
            <textarea
              value={form.address}
              onChange={(e) => set({ address: e.target.value })}
              rows={2}
              className="mt-1 w-full resize-none rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600">Catatan Penutup Struk</label>
            <input
              value={form.footerNote}
              onChange={(e) => set({ footerNote: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600">Lebar Kertas Printer</label>
            <select
              value={form.paperWidth}
              onChange={(e) => set({ paperWidth: Number(e.target.value) as 32 | 48 })}
              className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value={32}>32 karakter (58 mm)</option>
              <option value={48}>48 karakter (80 mm)</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => void saveStore()}
            disabled={busy === "store"}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy === "store" && <Loader2 size={14} className="animate-spin" />} Simpan
          </button>
          {savedMsg && <span className="text-xs font-semibold text-emerald-600">{savedMsg}</span>}
        </div>
      </section>

      {/* Printer bluetooth */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <Bluetooth size={16} className="text-emerald-600" /> Printer Mini Bluetooth
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          Struk dikirim dalam perintah ESC/POS melalui Web Bluetooth — didukung mayoritas printer
          thermal mini (58 mm / 80 mm). Klik &quot;Uji Koneksi&quot; lalu pilih printer Anda; setelah
          itu tombol &quot;Cetak via Printer Bluetooth&quot; di struk langsung mengirim ke printer
          yang sama. Didukung Chrome/Edge (Android &amp; PC) melalui HTTPS.
        </p>
        {!bluetoothSupported() && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Browser saat ini tidak mendukung Web Bluetooth. Buka situs ini di Chrome/Edge untuk
            mencetak langsung ke printer bluetooth.
          </p>
        )}
        <button
          onClick={() => void handleTestPrinter()}
          disabled={busy === "printer"}
          className="mt-3 flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {busy === "printer" ? <Loader2 size={14} className="animate-spin" /> : <Bluetooth size={14} />}
          Uji Koneksi Printer
        </button>
        {printerMsg && (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-xs ${
              printerMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
            }`}
          >
            {printerMsg.text}
          </p>
        )}
      </section>

      {/* Payment gateway */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <CreditCard size={16} className="text-emerald-600" /> Payment Gateway — QRIS (DANA Gapura)
        </h2>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-sky-50 px-3 py-2.5 text-[11px] leading-relaxed text-sky-800">
          <Info size={13} className="mt-0.5 shrink-0" />
          <p>
            <b>Mode Demo</b>: QR dibuat dengan payload berformat QRIS asli (EMVCo + CRC16) dan status
            pembayaran disimulasikan lunas ±15 detik — pas untuk mencoba alur kasir tanpa akuran
            merchant. <b>Mode Produksi</b>: aplikasi memanggil proxy milik Anda yang membungkus DANA
            Gapura SDK (Create Order &amp; Query Payment), karena private key merchant wajib berada di
            server, tidak di browser. Kontrak proxy: <code>POST /create-order</code> →
            <code>{" { partnerReferenceNo, merchantId, amount } → { qrString | webRedirectUrl, referenceNo }"}</code>{" "}
            dan <code>POST /query-payment</code> →
            <code>{" { partnerReferenceNo } → { status: paid|pending|failed|expired }"}</code>.
          </p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-zinc-600">Mode Gateway</label>
            <select
              value={form.gateway.mode}
              onChange={(e) => set({ gateway: { ...form.gateway, mode: e.target.value as "demo" | "production" } })}
              className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="demo">Demo (simulasi lokal)</option>
              <option value="production">Produksi (proxy DANA Gapura)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-600">Merchant ID Gapura</label>
            <input
              value={form.gateway.merchantId}
              onChange={(e) => set({ gateway: { ...form.gateway, merchantId: e.target.value } })}
              placeholder="ID102xxxxxxxxx"
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-zinc-600">
              URL Proxy Backend (mode produksi)
            </label>
            <input
              value={form.gateway.baseUrl}
              onChange={(e) => set({ gateway: { ...form.gateway, baseUrl: e.target.value } })}
              placeholder="https://api-warunganda.com/dana-gapura"
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>
        <button
          onClick={() => void saveGateway()}
          disabled={busy === "gateway"}
          className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy === "gateway" && <Loader2 size={14} className="animate-spin" />} Simpan Gateway
        </button>
      </section>

      {/* Data */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <Database size={16} className="text-emerald-600" /> Data Aplikasi
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          Semua data (produk, foto, transaksi, pengaturan) tersimpan lokal di perangkat Anda
          (IndexedDB) — tidak perlu server. Fitur ini membantu mencoba aplikasi dengan data contoh
          sebelum dipakai serius.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => void handleDemo()}
            disabled={busy === "demo"}
            className="flex items-center gap-2 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:border-emerald-500 hover:text-emerald-600 disabled:opacity-50"
          >
            {busy === "demo" ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
            Isi Data Contoh (30 hari)
          </button>
          <button
            onClick={() => void handleReset()}
            disabled={busy === "reset"}
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
          >
            {busy === "reset" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            Hapus Semua Data
          </button>
        </div>
        {dataMsg && busy === null && (
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            <CheckCircle2 size={13} /> {dataMsg.text}
          </p>
        )}
      </section>
    </div>
  );
}
