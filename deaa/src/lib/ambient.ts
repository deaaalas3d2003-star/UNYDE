/**
 * Ambient light from a film: while a video plays, its picture is drawn
 * into a tiny canvas that sits behind it, blown up and blurred, so the
 * film seems to glow onto the page; and the page itself takes on the
 * film's average colour (the CSS variable --amb on <html>). The colour
 * is the average of the brighter, more saturated pixels, so a mostly
 * black frame with a green light reads as green, not grey.
 * Plain DOM, no framework: the static preview reuses it.
 */
export type Rgb = [number, number, number];

const SAMPLE_W = 32;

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
  { light = true }: { light?: boolean } = {},
): AmbientHandle {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let raf = 0;
  let lastSample = 0;
  let stopped = false;
  let current: Rgb | null = fallback ?? null;
  if (current && light) setPageLight(current);

  const draw = (now: number) => {
    if (stopped || !ctx) return;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (vw && vh && video.readyState >= 2) {
      const h = Math.max(1, Math.round((SAMPLE_W * vh) / vw));
      if (canvas.width !== SAMPLE_W || canvas.height !== h) {
        canvas.width = SAMPLE_W;
        canvas.height = h;
      }
      try {
        ctx.drawImage(video, 0, 0, SAMPLE_W, h);
        canvas.dataset.lit = "";
        if (now - lastSample > 220) {
          lastSample = now;
          const c = litColour(ctx.getImageData(0, 0, SAMPLE_W, h).data);
          if (c) {
            current = c;
            if (light) setPageLight(c);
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

/** Light the page in a colour without a video (a hovered film, a poster page). */
export function pageLight(rgb: Rgb | null, strength = 1) {
  if (typeof document !== "undefined") setPageLight(rgb, strength);
}
