/**
 * Membangun payload QRIS (EMVCo QR Code) format TLV dengan CRC16-CCITT.
 * Struktur mengikuti standar QRIS: tag 51 = ID_NPGS ("ID.CO.QRIS.WWW").
 */

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return id + len + value;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export interface QrisPayloadOptions {
  merchantName: string;
  merchantCity: string;
  /** Merchant PAN 15 digit, contoh: 936000099000000123 */
  pan: string;
  merchantId: string;
  amount: number;
  /** Referensi transaksi (partnerReferenceNo) */
  reference: string;
}

export function buildQrisPayload(opts: QrisPayloadOptions): string {
  const name = opts.merchantName.toUpperCase().slice(0, 25);
  const city = opts.merchantCity.toUpperCase().slice(0, 15);
  const pan = opts.pan.replace(/\D/g, "").padStart(15, "9").slice(0, 15);

  const parts = [
    tlv("00", "01"), // Payload Format Indicator
    tlv("01", "12"), // Point of Initiation: dynamic (sekali bayar)
    tlv(
      "51",
      tlv("00", "ID.CO.QRIS.WWW") +
        tlv("02", pan) +
        tlv("03", "ID10") + // kriteria merchant kecil
        tlv("04", opts.merchantId.slice(0, 25) || "ID102WARUNGDEMO")
    ),
    tlv("53", "360"), // Mata uang IDR
    tlv("54", String(Math.round(opts.amount))), // Nominal
    tlv("58", "ID"), // Negara
    tlv("59", name), // Nama merchant
    tlv("60", city), // Kota
    tlv("62", tlv("05", opts.reference.slice(0, 25))), // Referensi transaksi
  ];

  const payload = parts.join("") + "6304";
  return payload + crc16(payload);
}
