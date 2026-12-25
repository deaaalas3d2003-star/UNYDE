/**
 * The "deaa" logo in polished metal, live (WebGL, no library).
 *
 * The letters are drawn from their own strokes into a height map (each a
 * rounded tube, laid over the one before with a thin cut, as on the card),
 * and a shader lights that relief like chrome in a studio: the reflections
 * slide as the logo turns with the mouse or the phone's tilt (--px / --py
 * on the home panel), and drift slowly on their own. Scrolling it towards
 * the top of the screen (or pressing it) breaks it into particles of the
 * same metal; they come back together on the way back.
 *
 * Draws only while on screen and the tab is visible. Returns null where
 * WebGL is missing: the static logo underneath then stays. Plain DOM: the
 * static preview reuses it.
 */

const VB = { x: 0, y: 4, w: 262, h: 108 };
/** The logo takes this much of the canvas width; the rest is room for the particles. */
const FILL = 0.62;
const STEPS = 28;
const PARTICLES = 2200;

const QUAD_VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const QUAD_FS = `
precision highp float;
uniform sampler2D uH;
uniform vec2 uTex;
uniform vec2 uTilt;
uniform float uTime;
uniform float uAlpha;
uniform vec3 uTint;
uniform float uTintK;
varying vec2 vUv;

float h(vec2 p) { return texture2D(uH, p).r; }

vec3 env(vec3 r) {
  float y = r.y;
  vec3 c = mix(vec3(0.03), vec3(0.62), smoothstep(-0.35, 0.7, y));
  c += vec3(1.25) * exp(-pow((y - 0.06) * 8.0, 2.0));
  c += vec3(1.6) * pow(max(dot(r, normalize(vec3(-0.6, 0.55, 0.58))), 0.0), 36.0);
  c += vec3(0.9) * pow(max(dot(r, normalize(vec3(0.75, 0.15, 0.65))), 0.0), 14.0);
  c += vec3(0.25) * smoothstep(0.85, 1.0, r.z);
  return c;
}

void main() {
  vec2 e = 1.4 / uTex;
  float l = h(vUv - vec2(e.x, 0.0));
  float rr = h(vUv + vec2(e.x, 0.0));
  float d = h(vUv - vec2(0.0, e.y));
  float u = h(vUv + vec2(0.0, e.y));
  float c = h(vUv);
  float hb = (c * 4.0 + l + rr + d + u) / 8.0;
  if (hb < 0.015) discard;
  vec3 n = normalize(vec3(-(rr - l) * 5.0, -(u - d) * 5.0, 1.0));
  // Turning the logo turns the studio around it.
  float a = uTilt.x * 0.9 + sin(uTime * 0.21) * 0.22;
  float b = uTilt.y * 0.6 + cos(uTime * 0.17) * 0.1;
  vec3 v = vec3(0.0, 0.0, 1.0);
  vec3 r = reflect(-v, n);
  r.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * r.xz;
  r.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * r.yz;
  // The studio takes the colour the page is lit in (--amb): the metal reflects
  // it, its brightest highlights staying white.
  vec3 e0 = env(r);
  vec3 base = vec3(0.93, 0.94, 0.97);
  vec3 tc = mix(base, 0.3 + uTint * 0.9, uTintK);
  vec3 col = e0 * mix(tc, base, clamp(e0.r - 1.0, 0.0, 1.0));
  // Darker where the tube turns away, like a real rounded edge.
  col *= mix(0.55, 1.0, n.z);
  float alpha = smoothstep(0.015, 0.09, hb) * uAlpha;
  gl_FragColor = vec4(col * alpha, alpha);
}`;

const PTS_VS = `
attribute vec2 aBase;
attribute vec4 aRnd;
uniform float uP;
uniform float uTime;
uniform vec2 uTilt;
uniform float uSize;
uniform float uAspect;
varying float vShade;
varying float vA;
void main() {
  vec2 dir = normalize(aRnd.xy + vec2(0.0001));
  float k = uP * (0.35 + aRnd.z * 0.9);
  vec2 p = aBase + dir * k * vec2(1.0, uAspect) * 0.75;
  p += vec2(sin(uTime * 1.3 + aRnd.w * 6.28), cos(uTime * 1.1 + aRnd.z * 6.28)) * 0.025 * uP;
  p += uTilt * vec2(0.05, -0.05) * aRnd.z * uP;
  gl_Position = vec4(p, 0.0, 1.0);
  gl_PointSize = uSize * (0.7 + aRnd.w * 0.8);
  vShade = 0.55 + 0.45 * sin(aRnd.w * 12.0 + uTime * 2.0 + uTilt.x * 3.0);
  vA = smoothstep(0.0, 0.1, uP) * (1.0 - uP * 0.35);
}`;

const PTS_FS = `
precision mediump float;
varying float vShade;
varying float vA;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0) discard;
  float a = (1.0 - d) * vA;
  vec3 c = vec3(0.86, 0.87, 0.9) * vShade + vec3(0.5) * pow(1.0 - d, 4.0);
  gl_FragColor = vec4(c * a, a);
}`;

function compile(gl: WebGLRenderingContext, vs: string, fs: string) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  return prog;
}

/** The height map: rounded strokes, each letter cut into the one before. */
function heightMap(letters: string[], W: number, H: number) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const s = (W * FILL) / VB.w;
  ctx.setTransform(s, 0, 0, s, (W - VB.w * s) / 2 - VB.x * s, (H - VB.h * s) / 2 - VB.y * s);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of letters) {
    const p = new Path2D(d);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 19;
    ctx.stroke(p);
    ctx.globalCompositeOperation = "source-over";
    for (let k = 0; k < STEPS; k++) {
      const t = k / STEPS;
      ctx.lineWidth = 15 * Math.sqrt(1 - t * t);
      const g = Math.round(((k + 1) / STEPS) * 255);
      ctx.strokeStyle = `rgb(${g},${g},${g})`;
      ctx.stroke(p);
    }
  }
  return c;
}

export interface Logo3D {
  /** Break into particles and come back (a press). */
  burst: () => void;
  stop: () => void;
}

export function logo3d(
  canvas: HTMLCanvasElement,
  letters: string[],
  tiltFrom: HTMLElement | null,
  /** false: it stays whole near the top of the screen (the 404 page, where it starts there); pressing still breaks it. */
  scrollScatter = true,
): Logo3D | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true, alpha: true });
  if (!gl) return null;
  let quad: WebGLProgram;
  let pts: WebGLProgram;
  try {
    quad = compile(gl, QUAD_VS, QUAD_FS);
    pts = compile(gl, PTS_VS, PTS_FS);
  } catch {
    return null;
  }

  const dpr = Math.min(2, devicePixelRatio || 1);
  const TW = 1024;
  const TH = 512;
  const map = heightMap(letters, TW, TH);

  // The height map as a texture (flipped: WebGL's v runs upwards).
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // Particles: points on the metal, each with a direction, a speed and a phase.
  const data = map.getContext("2d")!.getImageData(0, 0, TW, TH).data;
  const base: number[] = [];
  const rnd: number[] = [];
  let tries = 0;
  while (base.length / 2 < PARTICLES && tries++ < PARTICLES * 60) {
    const x = Math.floor(Math.random() * TW);
    const y = Math.floor(Math.random() * TH);
    if (data[(y * TW + x) * 4] < 70) continue;
    base.push((x / TW) * 2 - 1, 1 - (y / TH) * 2);
    const ang = Math.random() * Math.PI * 2;
    rnd.push(Math.cos(ang), Math.sin(ang), Math.random(), Math.random());
  }
  const baseBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, baseBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(base), gl.STATIC_DRAW);
  const rndBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rndBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rnd), gl.STATIC_DRAW);
  const count = base.length / 2;

  const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const q = {
    pos: gl.getAttribLocation(quad, "aPos"),
    tex: U(quad, "uTex"),
    tilt: U(quad, "uTilt"),
    time: U(quad, "uTime"),
    alpha: U(quad, "uAlpha"),
    tint: U(quad, "uTint"),
    tintK: U(quad, "uTintK"),
    h: U(quad, "uH"),
  };
  const pp = {
    base: gl.getAttribLocation(pts, "aBase"),
    rnd: gl.getAttribLocation(pts, "aRnd"),
    p: U(pts, "uP"),
    time: U(pts, "uTime"),
    tilt: U(pts, "uTilt"),
    size: U(pts, "uSize"),
    aspect: U(pts, "uAspect"),
  };

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let raf = 0;
  let visible = false;
  let tx = 0;
  let ty = 0;
  let scrollP = 0;
  let burstP = 0;
  let burstAt = -1;
  const t0 = performance.now();

  function size() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  const tint = [1, 1, 1];
  let tintK = 0;

  function frame(now: number) {
    raf = 0;
    if (!visible || document.hidden) return;
    size();
    // Ease towards the tilt the page reports (mouse or phone).
    const px = parseFloat(tiltFrom?.style.getPropertyValue("--px") || "0") || 0;
    const py = parseFloat(tiltFrom?.style.getPropertyValue("--py") || "0") || 0;
    tx += (px - tx) * 0.08;
    ty += (py - ty) * 0.08;
    // Scrolled towards the top of the screen, it comes apart.
    const r = canvas.getBoundingClientRect();
    const target = scrollScatter ? Math.max(0, Math.min(1, (innerHeight * 0.32 - r.top) / (innerHeight * 0.3))) : 0;
    scrollP += (target - scrollP) * 0.12;
    if (burstAt >= 0) {
      const k = (now - burstAt) / 1700;
      burstP = k >= 1 ? 0 : Math.sin(Math.min(1, k) * Math.PI) ** 1.4;
      if (k >= 1) burstAt = -1;
    }
    const P = Math.max(scrollP, burstP);
    // The page's light colour, eased: the metal picks it up.
    const html = document.documentElement;
    const lit = html.hasAttribute("data-amb");
    const amb = (html.style.getPropertyValue("--amb") || "255 255 255").trim().split(/\s+/).map(Number);
    const k = lit ? Math.min(1, parseFloat(html.style.getPropertyValue("--amb-k") || "1") || 0) * 0.7 : 0;
    tintK += (k - tintK) * 0.06;
    for (let i = 0; i < 3; i++) tint[i] += ((amb[i] ?? 255) / 255 - tint[i]) * 0.06;
    const time = (now - t0) / 1000;

    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);

    const quadA = 1 - Math.min(1, P / 0.14);
    if (quadA > 0.001) {
      gl!.useProgram(quad);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, quadBuf);
      gl!.enableVertexAttribArray(q.pos);
      gl!.vertexAttribPointer(q.pos, 2, gl!.FLOAT, false, 0, 0);
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, tex);
      gl!.uniform1i(q.h, 0);
      gl!.uniform2f(q.tex, TW, TH);
      gl!.uniform2f(q.tilt, tx, ty);
      gl!.uniform1f(q.time, time);
      gl!.uniform1f(q.alpha, quadA);
      gl!.uniform3f(q.tint, tint[0], tint[1], tint[2]);
      gl!.uniform1f(q.tintK, tintK);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.disableVertexAttribArray(q.pos);
    }
    if (P > 0.002) {
      gl!.useProgram(pts);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, baseBuf);
      gl!.enableVertexAttribArray(pp.base);
      gl!.vertexAttribPointer(pp.base, 2, gl!.FLOAT, false, 0, 0);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, rndBuf);
      gl!.enableVertexAttribArray(pp.rnd);
      gl!.vertexAttribPointer(pp.rnd, 4, gl!.FLOAT, false, 0, 0);
      gl!.uniform1f(pp.p, P);
      gl!.uniform1f(pp.time, time);
      gl!.uniform2f(pp.tilt, tx, ty);
      gl!.uniform1f(pp.size, Math.max(3, canvas.width / 105));
      gl!.uniform1f(pp.aspect, canvas.width / canvas.height);
      gl!.drawArrays(gl!.POINTS, 0, count);
      gl!.disableVertexAttribArray(pp.base);
      gl!.disableVertexAttribArray(pp.rnd);
    }
    canvas.style.setProperty("--tx", tx.toFixed(3));
    canvas.style.setProperty("--ty", ty.toFixed(3));
    canvas.dataset.tint = tintK.toFixed(2);
    raf = requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  });
  io.observe(canvas);
  const onVis = () => {
    if (!document.hidden && visible && !raf) raf = requestAnimationFrame(frame);
  };
  document.addEventListener("visibilitychange", onVis);
  canvas.setAttribute("data-live", "");

  return {
    burst() {
      if (burstAt < 0) burstAt = performance.now();
    },
    stop() {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeAttribute("data-live");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
