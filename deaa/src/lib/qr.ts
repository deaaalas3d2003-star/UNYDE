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

/** A rounded rectangle as path data (r = corner radius). */
function rrect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
}

/** The same, drawn the other way round: inside a rrect it cuts a hole (nonzero fill). */
function rrectHole(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y}a${r} ${r} 0 0 0 ${-r} ${r}v${h - 2 * r}a${r} ${r} 0 0 0 ${r} ${r}h${w - 2 * r}a${r} ${r} 0 0 0 ${r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 0 ${-r} ${-r}z`;
}

/**
 * The look of the reference: the three corner marks as rounded squares
 * (a soft ring around a rounded block), every other module a dot, and dots
 * that touch joined into soft lines. Each dot keeps the whole of its own
 * cell's centre, so a reader sees exactly the same modules.
 */
function softPath(size: number, dark: (x: number, y: number) => boolean) {
  const inFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  let d = "";
  const r = 0.45;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!dark(x, y) || inFinder(x, y)) continue;
      d += rrect(x + 0.5 - r, y + 0.5 - r, 2 * r, 2 * r, r);
      // Joined to the right / below: a bar between the two dot centres.
      if (x + 1 < size && dark(x + 1, y) && !inFinder(x + 1, y)) d += `M${x + 0.5} ${y + 0.5 - r}h1v${2 * r}h-1z`;
      if (y + 1 < size && dark(x, y + 1) && !inFinder(x, y + 1)) d += `M${x + 0.5 - r} ${y + 0.5}h${2 * r}v1h${-2 * r}z`;
    }
  for (const [ox, oy] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    // A ring one module thick (the inner shape cuts the hole), and the 3×3 block.
    d += rrect(ox, oy, 7, 7, 2.1) + rrectHole(ox + 1, oy + 1, 5, 5, 1.3);
    d += rrect(ox + 2, oy + 2, 3, 3, 0.9);
  }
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
 * correction L), drawn soft (softPath). Without one it is a placeholder that only looks like a QR
 * code: the three corner squares plus seeded noise, with no format
 * information, so no reader can decode it and it can never send anyone to
 * a wrong address.
 */
export function qrMatrix(url: string | null): QrMatrix {
  if (url) {
    // Error correction L: the fewest, largest modules (29 × 29 for this
    // address), the open look of the reference. The rounded modules keep
    // every centre, so it still reads at once (checked in scripts/qa.mjs).
    const qr = QRCode.create(url, { errorCorrectionLevel: "L" });
    const { size, data } = qr.modules;
    return { size, path: softPath(size, (x, y) => !!data[y * size + x]), real: true };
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
