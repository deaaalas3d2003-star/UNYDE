/**
 * Ambient light from a film: while a video plays, its picture is drawn
 * into a tiny canvas that sits behind it, blown up, so the film seems to
 * glow onto the page. The softening, the fade at the edges and the boost
 * in colour are done here, on a few hundred pixels, instead of with a CSS
 * blur, which a phone would have to redo over the whole glow for every
 * frame of the film; and the page itself takes on the
 * film's average colour (the CSS variable --amb on <html>). The colour
 * is the average of the brighter, more saturated pixels, so a mostly
 * black frame with a green light reads as green, not grey.
 * Plain DOM, no framework: the static preview reuses it.
 */
export type Rgb = [number, number, number];

const SAMPLE_W = 16;
/** Empty pixels around the picture, so the glow fades out instead of ending in an edge. */
const PAD = 5;
const DRAW_MS = 66;
/* Phones: 6 a second. Each one copies a film frame back from the graphics
   chip, and on iPhone that, many times a second for minutes, can use up the
   memory the browser allows a page (it then reloads the page). The glow is
   blurred and blown up, so the slower rate barely shows. */
const PHONE_DRAW_MS = 160;
const drawMs = () =>
  typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? PHONE_DRAW_MS : DRAW_MS;

/**
 * The glow from a small frame: brighter and more saturated (like CSS
 * saturate(1.9) brightness(1.7)), softened, and fading to nothing
 * towards an ellipse's edge. `out` is (w + 2·PAD) × (h + 2·PAD).
 */
function glowPixels(src: Uint8ClampedArray, w: number, h: number, out: ImageData) {
  const W = out.width;
  const H = out.height;
  const d = out.data;
  for (let y = 0; y < H; y++) {
    const sy = Math.min(h - 1, Math.max(0, y - PAD));
    const ny = ((y + 0.5) / H) * 2 - 1;
    for (let x = 0; x < W; x++) {
      const sx = Math.min(w - 1, Math.max(0, x - PAD));
      const nx = ((x + 0.5) / W) * 2 - 1;
      const i = (sy * w + sx) * 4;
      const o = (y * W + x) * 4;
      const R = src[i];
      const G = src[i + 1];
      const B = src[i + 2];
      const L = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      d[o] = (L + (R - L) * 1.9) * 1.7;
      d[o + 1] = (L + (G - L) * 1.9) * 1.7;
      d[o + 2] = (L + (B - L) * 1.9) * 1.7;
      const fall = Math.max(0, 1 - Math.hypot(nx, ny));
      d[o + 3] = 255 * fall * fall * (3 - 2 * fall);
    }
  }
  // Two passes of a small box blur: the browser's smooth scaling does the rest.
  const tmp = new Uint8ClampedArray(d.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        for (let c = 0; c < 4; c++) {
          let sum = 0;
          let n = 0;
          for (let k = -1; k <= 1; k++) {
            const xx = pass ? x : x + k;
            const yy = pass ? y + k : y;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            sum += d[(yy * W + xx) * 4 + c];
            n++;
          }
          tmp[(y * W + x) * 4 + c] = sum / n;
        }
      }
    }
    d.set(tmp);
  }
}

function setPageLight(rgb: Rgb | null, strength = 1) {
  const root = document.documentElement;
  if (!rgb) {
    root.removeAttribute("data-amb");
    return;
  }
  root.style.setProperty("--amb", rgb.map((n) => Math.round(n)).join(" "));
  root.style.setProperty("--amb-k", strength.toFixed(3));
  root.setAttribute("data-amb", "");
}

/** Average of the lit, coloured pixels of an RGBA buffer. */
function litColour(data: Uint8ClampedArray): Rgb | null {
  let r = 0;
  let g = 0;
  let b = 0;
  let w = 0;
  for (let i = 0; i < data.length; i += 4) {
    const R = data[i];
    const G = data[i + 1];
    const B = data[i + 2];
    const max = Math.max(R, G, B);
    const min = Math.min(R, G, B);
    const weight = (max / 255) ** 2 * (0.25 + (max ? (max - min) / max : 0));
    r += R * weight;
    g += G * weight;
    b += B * weight;
    w += weight;
  }
  if (w < 0.5) return null;
  // Lift it to a usable light: keep the hue, bring the brightest channel up.
  const c: Rgb = [r / w, g / w, b / w];
  const top = Math.max(...c, 1);
  const k = Math.min(2.2, 235 / top);
  return [c[0] * k, c[1] * k, c[2] * k];
}

export interface AmbientHandle {
  stop: () => void;
}

/**
 * Glow a canvas from a video (and, unless `light` is false, the page
 * too). `fallback` is the film's colour, used until
 * the first frame is drawn (and when the browser cannot read the frame).
 */
export function ambient(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  fallback?: Rgb,
  { light = true, onColour }: { light?: boolean; onColour?: (c: Rgb) => void } = {},
): AmbientHandle {
  const out = canvas.getContext("2d");
  const sample = document.createElement("canvas");
  const ctx = sample.getContext("2d", { willReadFrequently: true });
  let raf = 0;
  let lastSample = 0;
  let stopped = false;
  let current: Rgb | null = fallback ?? null;
  let img: ImageData | null = null;
  if (current && light) setPageLight(current);

  let lastDraw = -Infinity;
  const every = drawMs();
  const draw = (now: number) => {
    if (stopped || !ctx || !out) return;
    // 15 frames a second of glow look the same as 60, and each one copies a
    // video frame back from the graphics chip.
    if (now - lastDraw < every && !video.paused) {
      raf = requestAnimationFrame(draw);
      return;
    }
    lastDraw = now;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (vw && vh && video.readyState >= 2) {
      const h = Math.max(1, Math.round((SAMPLE_W * vh) / vw));
      if (sample.width !== SAMPLE_W || sample.height !== h) {
        sample.width = SAMPLE_W;
        sample.height = h;
        canvas.width = SAMPLE_W + 2 * PAD;
        canvas.height = h + 2 * PAD;
        img = out.createImageData(canvas.width, canvas.height);
      }
      try {
        ctx.drawImage(video, 0, 0, SAMPLE_W, h);
        const data = ctx.getImageData(0, 0, SAMPLE_W, h).data;
        glowPixels(data, SAMPLE_W, h, img!);
        out.putImageData(img!, 0, 0);
        canvas.dataset.lit = "";
        if (now - lastSample > 220) {
          lastSample = now;
          const c = litColour(data);
          if (c) {
            current = c;
            if (light) setPageLight(c);
            onColour?.(c);
          }
        }
      } catch {
        // A frame that cannot be read: keep the last colour.
      }
    }
    if (!video.paused && !video.ended) raf = requestAnimationFrame(draw);
  };

  const onPlay = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  };
  const onSeeked = () => requestAnimationFrame(draw);
  video.addEventListener("play", onPlay);
  video.addEventListener("seeked", onSeeked);
  video.addEventListener("loadeddata", onSeeked);
  if (!video.paused) onPlay();
  else if (video.readyState >= 2) onSeeked();

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("loadeddata", onSeeked);
      if (light) setPageLight(null);
    },
  };
}

/**
 * The colour of a picture, worked out the same way as a film's (its lit,
 * coloured pixels), once it has loaded. Null if it cannot be read.
 */
export function imageColour(img: HTMLImageElement): Promise<Rgb | null> {
  const read = (): Rgb | null => {
    try {
      const c = document.createElement("canvas");
      c.width = 24;
      c.height = Math.max(1, Math.round((24 * img.naturalHeight) / Math.max(1, img.naturalWidth)));
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return litColour(ctx.getImageData(0, 0, c.width, c.height).data);
    } catch {
      return null;
    }
  };
  if (img.complete && img.naturalWidth) return Promise.resolve(read());
  return new Promise((done) => {
    img.addEventListener("load", () => done(read()), { once: true });
    img.addEventListener("error", () => done(null), { once: true });
  });
}

/** Light the page in a colour without a video (a hovered film, a poster page). */
export function pageLight(rgb: Rgb | null, strength = 1) {
  if (typeof document !== "undefined") setPageLight(rgb, strength);
}
