import QRCode from "qrcode";

export interface QrMatrix {
  size: number;
  /** One SVG path drawing every dark module, in module units. */
  path: string;
  /** False for the placeholder pattern, which scans to nothing. */
  real: boolean;
}

function toPath(size: number, dark: (x: number, y: number) => boolean) {
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (dark(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return d;
}

function finder(x: number, y: number, ox: number, oy: number) {
  const dx = x - ox;
  const dy = y - oy;
  if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
  const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
  return ring !== 2;
}

/**
 * The QR code for the card. With a real URL it is a genuine code (error
 * correction M). Without one it is a placeholder that only looks like a QR
 * code: the three corner squares plus seeded noise, with no format
 * information, so no reader can decode it and it can never send anyone to
 * a wrong address.
 */
export function qrMatrix(url: string | null): QrMatrix {
  if (url) {
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
    const { size, data } = qr.modules;
    return { size, path: toPath(size, (x, y) => !!data[y * size + x]), real: true };
  }
  const size = 25;
  let seed = 0x9e3779b9;
  const rand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) % 1000) / 1000;
  };
  const cells: boolean[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const f = finder(x, y, 0, 0) ?? finder(x, y, size - 7, 0) ?? finder(x, y, 0, size - 7);
      const sep = (x <= 7 && y <= 7) || (x >= size - 8 && y <= 7) || (x <= 7 && y >= size - 8);
      // Rows 8 and columns 8 carry format information in a real code: leave them empty.
      cells.push(f ?? (sep || x === 8 || y === 8 ? false : rand() < 0.48));
    }
  return { size, path: toPath(size, (x, y) => cells[y * size + x]), real: false };
}
