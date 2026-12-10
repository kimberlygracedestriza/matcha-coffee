import { hexToRgb, type MorphDir, type MorphMode } from "./liquid";
import type { Palette } from "@/data/drinks";

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Must stay in step with front() / ribbonWidth() in liquid.ts
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uT;
uniform float uTime;
uniform float uMode;
uniform float uDir;
uniform vec2 uGlass;
uniform vec3 uFromA; uniform vec3 uFromB;
uniform vec3 uToA;   uniform vec3 uToB;
uniform vec3 uLiquid; uniform vec3 uCream;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash1(float n){ return fract(sin(n) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }

float easeInOut(float t){ float k = max(-2.0*t + 2.0, 0.0); return t < 0.5 ? 4.0*t*t*t : 1.0 - k*k*k / 2.0; }
// No pow() here: some GPUs return sin(PI) as a tiny negative and pow(negative) is NaN,
// which painted the whole background black. Outside (0, 1) the bell is exactly zero.
float bellf(float t){
  if (t <= 0.0 || t >= 1.0) return 0.0;
  float x = max(sin(3.14159265 * t), 0.0);
  return x * (1.6 - 0.6 * x);
}

float frontf(float p){
  float e = easeInOut(uT); float b = bellf(uT);
  if (uMode > 0.5) {
    float w = 0.1*sin(p*3.4 + uTime*2.2 + 0.6) + 0.055*sin(p*8.3 - uTime*3.1 + 2.0) + 0.025*sin(p*19.0 + uTime*5.3);
    return -0.28 + 1.6*e + b*w;
  }
  float w = 0.07*sin(p*5.3 + uTime*2.6 + 0.5) + 0.04*sin(p*11.7 - uTime*3.9 + 2.1) + 0.018*sin(p*27.0 + uTime*6.1);
  return -0.2 + 1.45*e + b*w;
}

vec3 scene(vec2 uv, vec3 A, vec3 B){
  float aspect = uRes.x / uRes.y;
  vec2 d = (uv - uGlass) * vec2(aspect, 1.0);
  float r = length(d * vec2(0.9, 1.0));
  vec3 col = mix(A, B, smoothstep(0.08, 1.15, r));
  // slow drifting liquid light
  float n = fbm(uv * vec2(2.2, 1.6) + vec2(uTime * 0.025, -uTime * 0.018));
  col = mix(col, mix(A, B, 0.55), (n - 0.5) * 0.35);
  // soft halo behind the glass
  col += (A - col) * smoothstep(0.5, 0.0, r) * 0.45;
  // floor plane: a touch darker below the glass base
  col *= 1.0 - smoothstep(0.75, 1.15, uv.y) * 0.06;
  return col;
}

void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y); // y down, like the DOM
  float s; float p; vec2 flow;
  if (uMode > 0.5) { s = uv.y; p = uv.x; flow = vec2(0.0, 1.0); }
  else if (uDir > 0.0) { s = 1.0 - uv.x; p = uv.y; flow = vec2(-1.0, 0.0); }
  else { s = uv.x; p = uv.y; flow = vec2(1.0, 0.0); }

  // settled states: no front, no ribbon; draw the resting background directly
  if (uT <= 0.0 || uT >= 1.0) {
    vec3 rest = uT >= 1.0 ? scene(uv, uToA, uToB) : scene(uv, uFromA, uFromB);
    rest += (hash(uv * uRes + fract(uTime) * 61.0) - 0.5) * 0.028;
    gl_FragColor = vec4(rest, 1.0);
    return;
  }

  float b = bellf(uT);
  float f = frontf(p);
  float rib = (uMode > 0.5 ? 0.1 : 0.065) * b;
  float dist = s - f;

  // displacement: liquid pushes the image ahead of the front and drags it behind
  float push = exp(-abs(dist) * 9.0) * b;
  float wob = fbm(uv * 6.0 + uTime * 0.6) - 0.5;
  vec2 duv = uv + flow * push * 0.045 + vec2(wob) * push * 0.03;

  vec3 oldC = scene(duv, uFromA, uFromB);
  vec3 newC = scene(duv - flow * push * 0.03, uToA, uToB);

  float aa = 1.6 / uRes.y;
  float inNew = 1.0 - smoothstep(-aa, aa, dist);
  vec3 col = mix(oldC, newC, inNew);

  // drips running ahead of the signature pour
  float drip = 0.0;
  if (uMode > 0.5) {
    float cols = 22.0;
    float cid = floor(p * cols);
    float r = hash1(cid * 7.13 + 1.0);
    float cx = (cid + 0.5 + (r - 0.5) * 0.5) / cols;
    float wdt = (0.006 + 0.01 * r);
    float dd = abs(p - cx) / wdt;
    float len = (0.04 + 0.2 * hash1(cid * 3.7)) * b * step(0.3, r);
    float tip = f + rib + len * sqrt(max(0.0, 1.0 - dd * dd));
    drip = (1.0 - smoothstep(-aa, aa, s - tip)) * step(dd, 1.0) * step(f + rib * 0.5, s);
  }

  // ribbon band: liquid with a glossy highlight and a thin cream lip
  if (rib > 0.0005) {
    float k = dist / rib;
    float band = smoothstep(-aa, aa, dist) * (1.0 - smoothstep(rib - aa, rib + aa, dist));
    vec3 rc = mix(uLiquid * 1.08, uLiquid * 0.72, clamp(k, 0.0, 1.0));
    rc += uCream * smoothstep(0.18, 0.0, abs(k - 0.32)) * 0.22;
    rc += vec3(1.0) * smoothstep(0.06, 0.0, abs(k - 0.12)) * 0.12 * (0.6 + wob);
    col = mix(col, rc, band);
    float lipW = rib * 0.16;
    float lip = smoothstep(rib - aa, rib + aa, dist) * (1.0 - smoothstep(rib + lipW - aa, rib + lipW + aa, dist));
    col = mix(col, uCream, lip * 0.9);
    col = mix(col, uLiquid * 0.85, drip);
  }

  // film grain
  col += (hash(uv * uRes + fract(uTime) * 61.0) - 0.5) * 0.028;
  gl_FragColor = vec4(col, 1.0);
}
`;

type RGB = [number, number, number];
export type GLPalette = { a: RGB; b: RGB; liquid: RGB; cream: RGB };

export const toGLPalette = (p: Palette): GLPalette => ({
  a: hexToRgb(p.bgA),
  b: hexToRgb(p.bgB),
  liquid: hexToRgb(p.liquid),
  cream: hexToRgb(p.cream),
});

export class LiquidGL {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private visible = true;
  private lastIdle = 0;
  t = 0;
  mode: MorphMode = 0;
  dir: MorphDir = 1;
  from: GLPalette;
  to: GLPalette;
  glass: [number, number] = [0.5, 0.55];
  time = 0;

  static create(canvas: HTMLCanvasElement, initial: GLPalette): LiquidGL | null {
    try {
      const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }) as WebGLRenderingContext | null;
      if (!gl) return null;
      return new LiquidGL(canvas, gl, initial);
    } catch {
      return null;
    }
  }

  private constructor(private canvas: HTMLCanvasElement, gl: WebGLRenderingContext, initial: GLPalette) {
    this.gl = gl;
    this.from = initial;
    this.to = initial;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
    this.prog = prog;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["uRes", "uT", "uTime", "uMode", "uDir", "uGlass", "uFromA", "uFromB", "uToA", "uToB", "uLiquid", "uCream"]) {
      this.u[n] = gl.getUniformLocation(prog, n);
    }
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * 0.8;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl.viewport(0, 0, w, h);
    }
  }

  setVisible(v: boolean) {
    this.visible = v;
  }

  get transitioning() {
    return this.t > 0 && this.t < 1;
  }

  /** Called from the shared GSAP ticker with the shared clock (seconds). */
  frame(time: number) {
    if (!this.visible) return;
    // idle drift renders at ~30fps; morphs render every frame
    if (!this.transitioning && time - this.lastIdle < 0.033) return;
    this.lastIdle = time;
    this.time = time;
    this.draw();
  }

  draw() {
    const { gl, u } = this;
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uMode, this.mode);
    gl.uniform1f(u.uDir, this.dir);
    gl.uniform2f(u.uGlass, this.glass[0], this.glass[1]);
    gl.uniform3fv(u.uFromA, this.from.a);
    gl.uniform3fv(u.uFromB, this.from.b);
    gl.uniform3fv(u.uToA, this.to.a);
    gl.uniform3fv(u.uToB, this.to.b);
    gl.uniform3fv(u.uLiquid, this.to.liquid);
    gl.uniform3fv(u.uCream, this.to.cream);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy() {
    this.visible = false;
  }
}
