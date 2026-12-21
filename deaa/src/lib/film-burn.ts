/**
 * Film burn: a short, one-off overlay that looks like a strip of film
 * catching light and burning through. Drawn on a tiny canvas (fractal
 * noise thresholded over time, so the burn front is ragged and different
 * every time), scaled up and softened, with light leaks, an exposure
 * flicker and grain on top. It never blocks clicks and does nothing with
 * reduced motion. Plain DOM, no framework: the static preview reuses it.
 */

export type Rgb = [number, number, number];

export interface BurnOptions {
  /** The film's own colour: the rim of the burn and the leaks take it. */
  tint?: Rgb;
  /** Where the burn starts, in viewport pixels. Defaults to a random corner. */
  origin?: { x: number; y: number };
  /** Total length in ms. */
  duration?: number;
  /** "full" burns through to white; "leak" is only light leaks and flicker. */
  kind?: "full" | "leak";
  /** Where to put the layer (an open <dialog> sits above everything else). */
  host?: HTMLElement;
}

const WARM: Rgb = [255, 168, 92];

function reducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Seeded fractal value noise on a w × h grid, values 0..1. */
function fbm(w: number, h: number, seed: number) {
  let s = seed >>> 0 || 1;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const out = new Float32Array(w * h);
  let amp = 1;
  let total = 0;
  for (let cell = 24; cell >= 3; cell = Math.floor(cell / 2)) {
    const gw = Math.ceil(w / cell) + 2;
    const gh = Math.ceil(h / cell) + 2;
    const g = new Float32Array(gw * gh).map(rnd);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const fx = x / cell;
        const fy = y / cell;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const tx = fx - ix;
        const ty = fy - iy;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        const a = g[iy * gw + ix];
        const b = g[iy * gw + ix + 1];
        const c = g[(iy + 1) * gw + ix];
        const d = g[(iy + 1) * gw + ix + 1];
        out[y * w + x] += amp * (a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy);
      }
    total += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

let running: (() => void) | null = null;

export function playBurn(opts: BurnOptions = {}): Promise<void> {
  if (typeof document === "undefined" || reducedMotion()) return Promise.resolve();
  running?.();

  const kind = opts.kind ?? "full";
  const duration = opts.duration ?? (kind === "full" ? 1250 : 900);
  const tint = opts.tint ?? WARM;
  const vw = innerWidth;
  const vh = innerHeight;
  const corners = [
    { x: 0, y: 0 },
    { x: vw, y: 0 },
    { x: 0, y: vh },
    { x: vw, y: vh },
  ];
  const origin = opts.origin ?? corners[Math.floor(Math.random() * 4)];

  const root = document.createElement("div");
  root.className = `burn burn--${kind}`;
  root.setAttribute("aria-hidden", "true");
  root.style.setProperty("--burn-tint", tint.join(" "));
  root.style.setProperty("--burn-x", `${(origin.x / vw) * 100}%`);
  root.style.setProperty("--burn-y", `${(origin.y / vh) * 100}%`);
  root.style.setProperty("--burn-ms", `${duration}ms`);
  root.innerHTML =
    '<canvas class="burn__fire"></canvas><span class="burn__leak burn__leak--a"></span><span class="burn__leak burn__leak--b"></span><span class="burn__flash"></span><span class="burn__grain"></span>';
  (opts.host ?? document.body).appendChild(root);

  const canvas = root.querySelector("canvas")!;
  const W = 112;
  const H = Math.max(40, Math.round((W * vh) / vw));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const noise = fbm(W, H, (Math.random() * 2 ** 32) | 0);
  // Distance from the origin, 0 at the start point, about 1 at the far side.
  const ox = (origin.x / vw) * W;
  const oy = (origin.y / vh) * H;
  const far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy));
  const dist = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dist[y * W + x] = Math.hypot(x - ox, y - oy) / far;
  const img = ctx?.createImageData(W, H);

  return new Promise((resolve) => {
    let raf = 0;
    const start = performance.now();
    const finish = () => {
      cancelAnimationFrame(raf);
      root.remove();
      if (running === finish) running = null;
      resolve();
    };
    running = finish;

    const frame = (now: number) => {
      const p = (now - start) / duration;
      if (p >= 1) return finish();
      if (kind === "full" && ctx && img) {
        // The burn front sweeps out from the origin, then the whole layer fades.
        const front = mix(-0.25, 1.35, ease(p / 0.62));
        const fade = 1 - ease((p - 0.55) / 0.45);
        const d = img.data;
        for (let i = 0; i < W * H; i++) {
          const f = dist[i] * 0.8 + noise[i] * 0.55;
          const v = front - f;
          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;
          if (v > 0.16) {
            // burnt through: white-hot, slightly warm
            r = 255;
            g = 249;
            b = 236;
            a = 245;
          } else if (v > 0.07) {
            // the glowing rim, from the film's tint to yellow-white
            const t = (v - 0.07) / 0.09;
            r = mix(255, 255, t);
            g = mix(Math.max(tint[1], 120), 240, t);
            b = mix(Math.min(tint[2], 90), 200, t);
            a = 240;
          } else if (v > 0) {
            // the deep colour right at the edge
            const t = v / 0.07;
            r = mix(tint[0] * 0.75, 255, t);
            g = mix(tint[1] * 0.45, Math.max(tint[1], 120), t);
            b = mix(tint[2] * 0.35, Math.min(tint[2], 90), t);
            a = mix(200, 240, t);
          } else if (v > -0.05) {
            // scorched film just ahead of the flame
            a = mix(150, 0, -v / 0.05);
            r = 36;
            g = 18;
            b = 8;
          }
          d[i * 4] = r;
          d[i * 4 + 1] = g;
          d[i * 4 + 2] = b;
          d[i * 4 + 3] = a * fade;
        }
        ctx.putImageData(img, 0, 0);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // A safety net if the tab is hidden and frames stop.
    setTimeout(finish, duration + 400);
  });
}

/** Plays a burn the first time a page opens, unless the DEAA® intro is on screen. */
export function burnOnArrival(opts: BurnOptions = {}) {
  if (typeof document === "undefined") return;
  // The intro (CSS only) covers the first ~2 s of a session's first page.
  if (document.documentElement.dataset.intro !== "seen" && performance.now() < 2300) return;
  playBurn(opts);
}
