/** Validasi barcode EAN-13, UPC-A (12 digit) dan EAN-8 dengan checksum. */

export function isValidEan13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(code[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10 === Number(code[12]);
}

export function isValidUpcA(code: string): boolean {
  if (!/^\d{12}$/.test(code)) return false;
  // UPC-A identik dengan EAN-13 dengan leading 0
  return isValidEan13("0" + code);
}

export function isValidEan8(code: string): boolean {
  if (!/^\d{8}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    sum += Number(code[i]) * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10 === Number(code[7]);
}

export function isValidBarcode(code: string): boolean {
  const c = code.trim();
  if (/^\d{13}$/.test(c)) return isValidEan13(c);
  if (/^\d{12}$/.test(c)) return isValidUpcA(c);
  if (/^\d{8}$/.test(c)) return isValidEan8(c);
  return false;
}

/** Barcode apa pun yang cukup mirip untuk dicari di database (digit 6-14). */
export function isLikelyBarcode(code: string): boolean {
  return /^\d{6,14}$/.test(code.trim());
}

/** Digit ke-13 untuk EAN-13 dari 12 digit pertama. */
export function ean13From12(base12: string): string {
  if (!/^\d{12}$/.test(base12)) throw new Error("Base harus 12 digit");
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(base12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return base12 + String((10 - (sum % 10)) % 10);
}
