"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, Draggable } from "@/lib/gsap";
import { DRINKS, SLOTS, VIDEO_BG, VIDEO_GLASS, type Drink } from "@/data/drinks";
import { LiquidGL, toGLPalette, type GLPalette } from "@/lib/liquidGL";
import { clipPolygon, easeInOut, front, ribbonWidth, toXY, type MorphDir, type MorphMode } from "@/lib/liquid";

export type HeroAPI = {
  goTo: (index: number) => void;
  entrance: (opts: { fromVideo: boolean; overlay: HTMLElement | null }) => Promise<void>;
};

const DEPTH = { bg: 0.35, headline: 0.5, mg: 0.8, glass: 0.45, fg: 1.6 } as const;
const MORPH_START = 0.14;

function letters(word: string) {
  return word
    .split("")
    .map((c) => `<span class="hl-letter">${c}</span>`)
    .join("");
}

function headlineSize(word: string) {
  return `min(${(140 / Math.max(word.length, 4)).toFixed(2)}vw, 34svh)`;
}

/** time (0..1 progress) at which the base of the front reaches flow coordinate s */
function progressAt(mode: MorphMode, s: number) {
  const target = mode === 1 ? (s + 0.28) / 1.6 : (s + 0.2) / 1.45;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (easeInOut(mid) < target) lo = mid;
    else hi = mid;
  }
  return Math.min(Math.max(lo, 0), 1);
}

const flowCoord = (mode: MorphMode, dir: MorphDir, x: number, y: number) =>
  mode === 1 ? y : dir === 1 ? 1 - x : x;

export default function Hero({ onReady }: { onReady: (api: HeroAPI) => void }) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ribbonRef = useRef<HTMLCanvasElement>(null);
  const fbOld = useRef<HTMLDivElement>(null);
  const fbRibbon = useRef<HTMLDivElement>(null);
  const fbNew = useRef<HTMLDivElement>(null);
  const glassBufs = useRef<(HTMLDivElement | null)[]>([]);
  const glassImgs = useRef<(HTMLImageElement | null)[]>([]);
  const headBufs = useRef<(HTMLDivElement | null)[]>([]);
  const slotEls = useRef<(HTMLDivElement | null)[]>([]);
  const slotImgs = useRef<(HTMLImageElement | null)[][]>(SLOTS.map(() => []));
  const layers = useRef<Record<string, HTMLDivElement | null>>({});
  const entryRig = useRef<HTMLDivElement>(null);
  const glassRig = useRef<HTMLDivElement>(null);
  const dragRig = useRef<HTMLDivElement>(null);
  const proxyRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const runRef = useRef<(target: number, dir?: MorphDir) => void>(() => {});

  const [active, setActive] = useState(0);
  const [detail, setDetail] = useState(0);
  const [fallback, setFallback] = useState(false);

  const st = useRef({
    cur: 0,
    buf: 0,
    busy: false,
    pending: null as null | { target: number; dir?: MorphDir },
    gl: null as LiquidGL | null,
    morph: { t: 0, mode: 0 as MorphMode, dir: 1 as MorphDir, on: false },
    fromPal: toGLPalette(DRINKS[0].palette),
    toPal: toGLPalette(DRINKS[0].palette),
    time: 0,
    reduced: false,
    entered: false,
  });

  /* ---------- helpers that write straight to the DOM ---------- */

  const setGlass = useCallback((b: number, d: Drink) => {
    const img = glassImgs.current[b];
    if (!img) return;
    if (img.getAttribute("src") !== d.image) img.src = d.image;
    img.alt = d.name;
    img.style.aspectRatio = `${d.w} / ${d.h}`;
    img.style.transform = `translateX(${(-d.bodyX * 100).toFixed(2)}%)`;
    const buf = glassBufs.current[b];
    buf?.style.setProperty("--liquid-shadow", d.palette.liquid);
  }, []);

  const setHeadline = useCallback((b: number, d: Drink) => {
    const el = headBufs.current[b];
    if (!el) return;
    el.innerHTML = letters(d.word);
    el.style.fontSize = headlineSize(d.word);
    el.setAttribute("aria-hidden", "true");
  }, []);

  const setSlots = useCallback((b: number, d: Drink) => {
    slotImgs.current.forEach((pair, i) => {
      const img = pair[b];
      if (img && img.getAttribute("src") !== d.sprites[i]) img.src = d.sprites[i];
    });
  }, []);

  const applyTheme = (d: Drink, duration = 0) => {
    const p = d.palette;
    const dark = p.ink.toUpperCase() === "#F3EBDD";
    const vars = { "--ink": p.ink, "--muted": p.muted, "--liquid": p.liquid, "--cream": p.cream, "--bg-a": p.bgA, "--bg-b": p.bgB, "--cream-ui": dark ? "#2B160D" : "#F3EBDD" };
    if (duration) return gsap.to(document.documentElement, { ...vars, duration, ease: "power2.inOut" });
    gsap.set(document.documentElement, vars);
  };

  /* ---------- per-frame liquid sync (shader, masks, fallback, ribbon) ---------- */

  const paintFallback = useCallback((from: GLPalette, to: GLPalette) => {
    const css = (p: GLPalette) =>
      `radial-gradient(ellipse 70% 80% at 50% 55%, rgb(${p.a.map((v) => v * 255).join(",")}) 0%, rgb(${p.b.map((v) => v * 255).join(",")}) 100%)`;
    if (fbOld.current) fbOld.current.style.background = css(from);
    if (fbNew.current) fbNew.current.style.background = css(to);
    if (fbRibbon.current) fbRibbon.current.style.background = `linear-gradient(90deg, rgb(${to.liquid.map((v) => v * 255).join(",")}), rgb(${to.cream.map((v) => v * 255).join(",")}))`;
  }, []);

  const drawRibbon = useCallback(() => {
    const c = ribbonRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const { morph, time, toPal } = st.current;
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    if (!morph.on || morph.t <= 0 || morph.t >= 1) return;
    const rib = ribbonWidth(morph.mode, morph.t) * 0.3;
    if (rib < 0.001) return;
    const N = 48;
    const a: [number, number][] = [];
    const b: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const p = i / N;
      const f = front(morph.mode, morph.t, p, time);
      a.push(toXY(morph.mode, morph.dir, f - 0.003, p));
      b.push(toXY(morph.mode, morph.dir, f + rib, p));
    }
    ctx.beginPath();
    a.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
    for (let i = b.length - 1; i >= 0; i--) ctx.lineTo(b[i][0] * w, b[i][1] * h);
    ctx.closePath();
    const rgb = (v: number[], k = 1, al = 1) => `rgba(${v.map((x) => Math.round(Math.min(255, x * 255 * k))).join(",")},${al})`;
    const [x0, y0] = toXY(morph.mode, morph.dir, 0.5, 0.5);
    const [x1, y1] = toXY(morph.mode, morph.dir, 0.5 + rib, 0.5);
    const g = ctx.createLinearGradient(x0 * w, y0 * h, x1 * w, y1 * h);
    g.addColorStop(0, rgb(toPal.liquid, 1.1, 0.95));
    g.addColorStop(0.45, rgb(toPal.cream, 1, 0.55));
    g.addColorStop(1, rgb(toPal.liquid, 0.85, 0.9));
    ctx.fillStyle = g;
    ctx.fill();
    // glossy edge
    ctx.beginPath();
    a.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = Math.max(1, w / 900);
    ctx.stroke();
  }, []);

  const syncMasks = useCallback(() => {
    const s = st.current;
    const { morph, time } = s;
    const inB = 1 - s.buf;
    const gIn = glassBufs.current[inB];
    const gOut = glassBufs.current[s.buf];
    if (!morph.on) return;
    const revealed = clipPolygon(morph.mode, morph.dir, morph.t, time, true);
    const hidden = clipPolygon(morph.mode, morph.dir, morph.t, time, false);
    if (gIn) gIn.style.clipPath = revealed;
    if (gOut) gOut.style.clipPath = hidden;
    if (!s.gl) {
      if (fbNew.current) fbNew.current.style.clipPath = revealed;
      if (fbRibbon.current) fbRibbon.current.style.clipPath = clipPolygon(morph.mode, morph.dir, morph.t, time, true, ribbonWidth(morph.mode, morph.t));
    }
    drawRibbon();
  }, [drawRibbon]);

  /* ---------- the Liquid Morph ---------- */

  const runMorph = useCallback(
    (target: number, dirHint?: MorphDir) => {
      const s = st.current;
      if (s.busy) {
        s.pending = { target, dir: dirHint };
        activeRef.current = target;
        setActive(target);
        window.dispatchEvent(new CustomEvent("tpc:active", { detail: target }));
        return;
      }
      if (target === s.cur || !s.entered) return;
      s.busy = true;
      const from = DRINKS[s.cur];
      const to = DRINKS[target];
      const dir: MorphDir = dirHint ?? (target > s.cur ? 1 : -1);
      const mode: MorphMode = from.category !== to.category ? 1 : 0;
      const D = s.reduced ? 0.7 : mode === 1 ? 1.8 : 1.5;
      const sweep = D * 0.78;
      const at = (flow: number) => MORPH_START + sweep * progressAt(mode, flow);
      const inB = 1 - s.buf;
      const outB = s.buf;
      setActive(target);
      activeRef.current = target;
      window.dispatchEvent(new CustomEvent("tpc:active", { detail: target }));

      setGlass(inB, to);
      setHeadline(inB, to);
      setSlots(inB, to);

      const gIn = glassBufs.current[inB]!;
      const gOut = glassBufs.current[outB]!;
      const imgIn = glassImgs.current[inB]!;
      const imgOut = glassImgs.current[outB]!;
      const hIn = headBufs.current[inB]!;
      const hOut = headBufs.current[outB]!;

      s.fromPal = toGLPalette(from.palette);
      s.toPal = toGLPalette(to.palette);
      s.morph = { t: 0, mode, dir, on: true };
      if (s.gl) {
        s.gl.mode = mode;
        s.gl.dir = dir;
        s.gl.from = s.fromPal;
        s.gl.to = s.toPal;
        s.gl.t = 0;
      } else {
        paintFallback(s.fromPal, s.toPal);
      }

      gsap.set(gIn, { visibility: "visible", zIndex: 2 });
      gsap.set(gOut, { zIndex: 1 });
      gsap.set(hIn, { visibility: "visible" });
      syncMasks();

      const tl = gsap.timeline({
        defaults: { overwrite: "auto" },
        onComplete: () => {
          s.morph.on = false;
          s.morph.t = 0;
          if (s.gl) {
            s.gl.from = s.toPal;
            s.gl.t = 0;
          } else {
            paintFallback(s.toPal, s.toPal);
            if (fbNew.current) fbNew.current.style.clipPath = "";
            if (fbRibbon.current) fbRibbon.current.style.clipPath = "polygon(0 0,0 0,0 0)";
          }
          gIn.style.clipPath = "";
          gOut.style.clipPath = "";
          gsap.set(gOut, { visibility: "hidden" });
          gsap.set(imgOut, { clearProps: "filter,scale,xPercent,yPercent" });
          gsap.set(hOut, { visibility: "hidden" });
          drawRibbon();
          s.buf = inB;
          s.cur = target;
          s.busy = false;
          const next = s.pending;
          s.pending = null;
          if (next && next.target !== target) runRef.current(next.target, next.dir);
        },
      });

      // drive the shared liquid front
      tl.to(s.morph, {
        t: 1,
        duration: sweep,
        ease: "none",
        onUpdate: () => {
          if (s.gl) s.gl.t = s.morph.t;
        },
        // the sweep is done: hand the shader its resting state straight away
        onComplete: () => {
          if (s.gl) {
            s.gl.from = s.toPal;
            s.gl.t = 0;
          }
        },
      }, MORPH_START);

      // 1. anticipation: the glass leans away from the incoming liquid, then settles
      const rig = glassRig.current!;
      if (!s.reduced) {
        tl.to(rig, mode === 1
          ? { y: -14, scale: 0.985, duration: 0.24, ease: "power2.out" }
          : { x: -dir * 18, skewX: dir * 1.2, scale: 0.99, duration: 0.24, ease: "power2.out" }, 0);
        tl.to(rig, mode === 1
          ? { y: 8, scale: 1.005, duration: sweep * 0.6, ease: "sine.inOut" }
          : { x: dir * 8, skewX: -dir * 0.6, scale: 1.004, duration: sweep * 0.6, ease: "sine.inOut" }, 0.24);
        tl.to(rig, { x: 0, y: 0, skewX: 0, scale: 1, duration: 0.8, ease: "elastic.out(1, 0.55)" }, D - 0.5);

        // incoming drink settles into the anchored pose, outgoing one is pushed by the liquid
        tl.fromTo(imgIn,
          { xPercent: mode === 1 ? 0 : dir * 2.2, yPercent: mode === 1 ? -2.5 : 0, scale: 1.035, filter: "blur(2px)" },
          { xPercent: 0, yPercent: 0, scale: 1, filter: "blur(0px)", duration: sweep * 0.85, ease: "power3.out" },
          at(0.3));
        tl.to(imgOut,
          { xPercent: mode === 1 ? 0 : -dir * 2.5, yPercent: mode === 1 ? 2.5 : 0, scale: 0.975, filter: "blur(2px)", duration: sweep * 0.6, ease: "power2.in" },
          MORPH_START);
      }

      // 2. headline transformation
      const outL = hOut.querySelectorAll(".hl-letter");
      const inL = hIn.querySelectorAll(".hl-letter");
      const staggerFrom = mode === 1 ? "center" : dir === 1 ? "end" : "start";
      tl.to(outL, {
        xPercent: mode === 1 ? 0 : -dir * 45,
        yPercent: mode === 1 ? 55 : -8,
        skewX: mode === 1 ? 0 : dir * 12,
        opacity: 0,
        filter: "blur(10px)",
        duration: 0.55,
        ease: "power3.in",
        stagger: { each: 0.028, from: staggerFrom },
      }, 0.1);
      tl.fromTo(inL,
        { xPercent: mode === 1 ? 0 : dir * 55, yPercent: mode === 1 ? -70 : 25, skewX: mode === 1 ? 0 : -dir * 14, opacity: 0, filter: "blur(12px)" },
        { xPercent: 0, yPercent: 0, skewX: 0, opacity: 1, filter: "blur(0px)", duration: 0.95, ease: "expo.out", stagger: { each: 0.035, from: staggerFrom } },
        at(0.42));

      // 3. ingredients ride the liquid: out ahead of the front, in behind it
      SLOTS.forEach((slot, i) => {
        const pair = slotImgs.current[i];
        const oImg = pair[outB];
        const iImg = pair[inB];
        if (!oImg || !iImg) return;
        const k = DEPTH[slot.depth];
        const fs = flowCoord(mode, dir, slot.x / 100, slot.y / 100);
        const hit = at(Math.max(fs - 0.05, 0));
        const vw = window.innerWidth / 100;
        const vh = window.innerHeight / 100;
        if (s.reduced) {
          tl.to(oImg, { opacity: 0, duration: 0.3 }, hit);
          tl.fromTo(iImg, { opacity: 0, x: 0, y: 0, scale: 1, rotation: slot.rot }, { opacity: 1, duration: 0.4 }, hit + 0.1);
          return;
        }
        tl.to(oImg, {
          x: mode === 1 ? (i % 2 ? 1 : -1) * 4 * vw * k : -dir * (22 + 10 * k) * vw * k,
          y: mode === 1 ? (30 + 12 * k) * vh * k : (i % 2 ? -1 : 1) * 5 * vh,
          rotation: `+=${(mode === 1 ? 50 : -dir * 70) * (0.6 + k * 0.3)}`,
          scale: 0.75,
          opacity: 0,
          duration: 0.6,
          ease: "power2.in",
        }, Math.max(hit - 0.3, 0.05));
        tl.fromTo(iImg,
          {
            x: mode === 1 ? (i % 2 ? -1 : 1) * 3 * vw : dir * (18 + 8 * k) * vw * k,
            y: mode === 1 ? -(26 + 10 * k) * vh * k : (i % 2 ? 1 : -1) * 6 * vh,
            rotation: slot.rot + (mode === 1 ? -60 : dir * 80),
            scale: 0.55,
            opacity: 0,
          },
          {
            x: 0, y: 0, rotation: slot.rot, scale: 1, opacity: 1,
            duration: 1.0 + k * 0.15,
            ease: slot.depth === "bg" ? "power3.out" : "back.out(1.4)",
          },
          hit + 0.04 + (slot.depth === "fg" ? 0.08 : 0));
      });

      // 4. theme + copy
      const theme = applyTheme(to, D * 0.5);
      if (theme) tl.add(theme, at(0.35));
      const lines = stageRef.current?.querySelectorAll(".detail-line");
      if (lines?.length) {
        tl.to(lines, { yPercent: -110, opacity: 0, duration: 0.35, ease: "power2.in", stagger: 0.015 }, 0.05);
      }
      tl.call(() => setDetail(target), [], at(0.5));
    },
    [drawRibbon, paintFallback, setGlass, setHeadline, setSlots, syncMasks],
  );

  useEffect(() => {
    runRef.current = runMorph;
  }, [runMorph]);

  // copy settles in once React has rendered the new drink
  const firstDetail = useRef(true);
  useLayoutEffect(() => {
    if (firstDetail.current) {
      firstDetail.current = false;
      return;
    }
    const lines = stageRef.current?.querySelectorAll(".detail-line");
    if (!lines?.length) return;
    gsap.fromTo(lines, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.03 });
    stageRef.current?.querySelectorAll<HTMLElement>(".meter-fill").forEach((el) => {
      gsap.fromTo(el, { scaleX: 0 }, { scaleX: Number(el.dataset.v) / 5, duration: 1, ease: "power3.out", delay: 0.15 });
    });
  }, [detail]);

  const next = useCallback(() => runMorph((activeRef.current + 1) % DRINKS.length, 1), [runMorph]);
  const prev = useCallback(() => runMorph((activeRef.current + DRINKS.length - 1) % DRINKS.length, -1), [runMorph]);

  /* ---------- entrance from the Perfect Pour ---------- */

  const entrance = useCallback<HeroAPI["entrance"]>(({ fromVideo, overlay }) => {
    return new Promise((resolve) => {
      const s = st.current;
      const stage = stageRef.current!;
      const er = entryRig.current!;
      const img = glassImgs.current[s.buf]!;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const d = DRINKS[0];

      // where the glass body sits in the live hero
      const r = img.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const bx = r.left - sr.left + r.width * d.bodyX;
      const by = r.top - sr.top + r.height * 0.6;
      const bodyH = r.height * 0.75;

      gsap.set(er, { transformOrigin: `${bx}px ${by}px` });
      if (fromVideo) {
        // match the final frame of the pour video (object-fit: cover)
        const sc = Math.max(W / 1920, H / 1080);
        const vx = W / 2 + (VIDEO_GLASS.cx * 1920 - 960) * sc;
        const vy = H / 2 + (VIDEO_GLASS.cy * 1080 - 540) * sc;
        const vh = VIDEO_GLASS.h * 1080 * sc * 0.92;
        gsap.set(er, { x: vx - bx, y: vy - by, scale: vh / bodyH, rotation: VIDEO_GLASS.tilt - 7.5, opacity: 0 });
      } else {
        gsap.set(er, { y: 40, scale: 0.94, opacity: 0 });
      }

      const startPal: GLPalette = toGLPalette({ ...d.palette, bgA: "#E8DECB", bgB: VIDEO_BG });
      s.fromPal = startPal;
      s.toPal = toGLPalette(d.palette);
      s.morph = { t: 0, mode: 1, dir: 1, on: true };
      if (s.gl) {
        s.gl.from = s.fromPal;
        s.gl.to = s.toPal;
        s.gl.mode = 1;
        s.gl.dir = 1;
        s.gl.t = 0;
      } else paintFallback(s.fromPal, s.toPal);

      const head = headBufs.current[s.buf]!.querySelectorAll(".hl-letter");
      const sprites = slotImgs.current.map((p) => p[s.buf]).filter(Boolean);
      const ui = stage.querySelectorAll("[data-ui]");
      gsap.set(head, { yPercent: 80, opacity: 0, filter: "blur(12px)" });
      gsap.set(sprites, { opacity: 0, scale: 0.4 });
      gsap.set(ui, { opacity: 0, y: 24 });

      const tl = gsap.timeline({
        onComplete: () => {
          s.morph.on = false;
          if (s.gl) {
            s.gl.from = s.toPal;
            s.gl.t = 0;
          } else paintFallback(s.toPal, s.toPal);
          if (fbNew.current) fbNew.current.style.clipPath = "";
          glassBufs.current[s.buf]!.style.clipPath = "";
          drawRibbon();
          gsap.set(er, { clearProps: "transform,opacity" });
          s.entered = true;
          resolve();
        },
      });
      // video and live glass cross-dissolve in the same place
      tl.to(er, { opacity: 1, duration: fromVideo ? 0.5 : 0.6, ease: "power1.out" }, 0);
      if (overlay) tl.to(overlay, { opacity: 0, duration: fromVideo ? 0.7 : 0.5, ease: "power1.inOut" }, fromVideo ? 0.15 : 0);
      // glass travels from the video pose to its anchored hero pose
      tl.to(er, { x: 0, y: 0, scale: 1, rotation: 0, duration: 1.5, ease: "power3.inOut" }, fromVideo ? 0.55 : 0.1);
      // a matcha pour floods the background from the top
      tl.to(s.morph, {
        t: 1,
        duration: 1.7,
        ease: "none",
        onUpdate: () => {
          if (s.gl) s.gl.t = s.morph.t;
          else {
            if (fbNew.current) fbNew.current.style.clipPath = clipPolygon(1, 1, s.morph.t, s.time, true);
          }
          drawRibbon();
        },
        onComplete: () => {
          if (s.gl) {
            s.gl.from = s.toPal;
            s.gl.t = 0;
          }
        },
      }, fromVideo ? 0.6 : 0.05);
      tl.to(head, { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.1, ease: "expo.out", stagger: { each: 0.05, from: "center" } }, fromVideo ? 1.1 : 0.45);
      sprites.forEach((sp, i) => {
        const slot = SLOTS[i];
        tl.fromTo(sp!,
          { x: (50 - slot.x) * W / 100 * 0.6, y: (55 - slot.y) * H / 100 * 0.6, rotation: slot.rot - 90, scale: 0.3, opacity: 0 },
          { x: 0, y: 0, rotation: slot.rot, scale: 1, opacity: 1, duration: 1.2, ease: "back.out(1.3)" },
          (fromVideo ? 1.25 : 0.55) + i * 0.04);
      });
      tl.to(ui, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.06 }, fromVideo ? 1.5 : 0.7);
    });
  }, [drawRibbon, paintFallback]);

  /* ---------- setup ---------- */

  useEffect(() => {
    const s = st.current;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = stageRef.current!;
    const d = DRINKS[0];
    setGlass(0, d);
    setHeadline(0, d);
    setSlots(0, d);
    gsap.set(glassBufs.current[1]!, { visibility: "hidden" });
    gsap.set(headBufs.current[1]!, { visibility: "hidden" });
    slotImgs.current.forEach((pair, i) => {
      gsap.set(pair[0]!, { rotation: SLOTS[i].rot });
      gsap.set(pair[1]!, { opacity: 0, rotation: SLOTS[i].rot });
    });
    applyTheme(d);

    // WebGL background, CSS mask fallback
    const gl = canvasRef.current && !s.reduced ? LiquidGL.create(canvasRef.current, toGLPalette(d.palette)) : null;
    s.gl = gl;
    if (!gl) {
      setFallback(true);
      paintFallback(s.fromPal, s.toPal);
    }

    const sizeCanvases = () => {
      gl?.resize();
      const c = ribbonRef.current;
      if (c) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        c.width = Math.round(c.clientWidth * dpr);
        c.height = Math.round(c.clientHeight * dpr);
      }
      if (gl) {
        const img = glassImgs.current[s.buf];
        const sr = stage.getBoundingClientRect();
        if (img) {
          const r = img.getBoundingClientRect();
          gl.glass = [(r.left - sr.left + r.width * DRINKS[s.cur].bodyX) / sr.width, (r.top - sr.top + r.height * 0.55) / sr.height];
        }
      }
    };
    sizeCanvases();
    window.addEventListener("resize", sizeCanvases);

    const t0 = performance.now();
    const tick = () => {
      s.time = (performance.now() - t0) / 1000;
      if (s.gl) s.gl.frame(s.time);
      if (s.morph.on && s.busy) syncMasks();
    };
    gsap.ticker.add(tick);

    // pause the shader when the hero is off screen
    const io = new IntersectionObserver(([e]) => gl?.setVisible(e.isIntersecting));
    io.observe(stage);

    // idle float for ingredients (subtle bob, no spinning)
    const floats = slotEls.current.map((el, i) =>
      el
        ? gsap.to(el, {
            y: (i % 2 ? -1 : 1) * (6 + (i % 3) * 4),
            rotation: (i % 2 ? 1 : -1) * 3,
            duration: 3.2 + (i % 4) * 0.7,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
            delay: i * 0.17,
          })
        : null,
    );

    // pointer parallax: background, midground, foreground at different depths
    const movers = (["bg", "headline", "mg", "glass", "fg"] as const).map((k) => {
      const el = layers.current[k];
      return el ? { k, x: gsap.quickTo(el, "x", { duration: 1.1, ease: "power3.out" }), y: gsap.quickTo(el, "y", { duration: 1.1, ease: "power3.out" }) } : null;
    });
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      movers.forEach((m) => {
        if (!m) return;
        const k = DEPTH[m.k];
        const sign = m.k === "headline" ? -1 : 1;
        m.x(nx * 34 * k * sign);
        m.y(ny * 22 * k * sign);
      });
    };
    if (!s.reduced) window.addEventListener("pointermove", onMove);

    // scroll parallax as the hero leaves
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: stage, start: "top top", end: "bottom top", scrub: true } });
      tl.to(layers.current.headline!, { yPercent: -35, ease: "none" }, 0)
        .to(layers.current.glass!, { yPercent: 14, ease: "none" }, 0)
        .to(layers.current.fg!, { yPercent: -45, ease: "none" }, 0)
        .to(layers.current.mg!, { yPercent: -15, ease: "none" }, 0)
        .to(layers.current.bg!, { yPercent: 10, ease: "none" }, 0)
        .to(stage.querySelectorAll("[data-ui]"), { opacity: 0, ease: "none", duration: 0.5 }, 0);
    }, stage);

    // drag / swipe
    let startX = 0;
    let startT = 0;
    const dragTo = gsap.quickTo(dragRig.current!, "x", { duration: 0.3, ease: "power3.out" });
    const [drag] = Draggable.create(proxyRef.current!, {
      type: "x",
      trigger: stage,
      minimumMovement: 8,
      allowContextMenu: true,
      zIndexBoost: false,
      onPress() {
        startX = this.x;
        startT = performance.now();
      },
      onDrag() {
        const dx = this.x - startX;
        dragTo(Math.sign(dx) * Math.min(Math.abs(dx) * 0.18, 70));
        stage.classList.add("is-dragging");
      },
      onRelease() {
        stage.classList.remove("is-dragging");
        const dx = this.x - startX;
        const v = Math.abs(dx) / Math.max(performance.now() - startT, 1);
        gsap.to(dragRig.current!, { x: 0, duration: 0.9, ease: "elastic.out(1, 0.5)", overwrite: true });
        gsap.set(proxyRef.current!, { x: 0 });
        if (Math.abs(dx) > 70 || (Math.abs(dx) > 24 && v > 0.5)) {
          if (dx < 0) runMorph((activeRef.current + 1) % DRINKS.length, 1);
          else runMorph((activeRef.current + DRINKS.length - 1) % DRINKS.length, -1);
        }
      },
    });

    // keyboard
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (window.scrollY > window.innerHeight * 0.6) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        runMorph((activeRef.current + 1) % DRINKS.length, 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        runMorph((activeRef.current + DRINKS.length - 1) % DRINKS.length, -1);
      } else if (/^[1-8]$/.test(e.key)) {
        runMorph(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKey);

    onReady({ goTo: (i) => runMorph(i), entrance });

    return () => {
      window.removeEventListener("resize", sizeCanvases);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
      gsap.ticker.remove(tick);
      io.disconnect();
      floats.forEach((f) => f?.kill());
      ctx.revert();
      drag.kill();
      gl?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const registerSlot = useCallback((i: number, el: HTMLDivElement | null) => {
    slotEls.current[i] = el;
  }, []);
  const registerImg = useCallback((i: number, b: number, el: HTMLImageElement | null) => {
    slotImgs.current[i][b] = el;
  }, []);

  const d = DRINKS[detail];
  const matchaIdx = DRINKS.findIndex((x) => x.category === "matcha");
  const coffeeIdx = DRINKS.findIndex((x) => x.category === "coffee");
  const activeCat = DRINKS[active].category;

  return (
    <section ref={stageRef} id="top" className="hero relative h-[100svh] min-h-[600px] w-full overflow-hidden select-none" aria-roledescription="carousel" aria-label="Signature drinks">
      {/* background: WebGL liquid, CSS mask fallback */}
      <div ref={(el) => { layers.current.bgPlane = el; }} className="absolute inset-0">
        <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full ${fallback ? "hidden" : ""}`} aria-hidden />
        {fallback && (
          <>
            <div ref={fbOld} className="absolute inset-0" />
            <div ref={fbRibbon} className="absolute inset-0" style={{ clipPath: "polygon(0 0,0 0,0 0)" }} />
            <div ref={fbNew} className="absolute inset-0" style={{ clipPath: "polygon(0 0,0 0,0 0)" }} />
          </>
        )}
      </div>

      {/* background ingredients */}
      <div ref={(el) => { layers.current.bg = el; }} className="pointer-events-none absolute inset-0">
        {SLOTS.map((slot, i) => slot.depth === "bg" && <SlotEl key={i} i={i} onSlot={registerSlot} onImg={registerImg} />)}
      </div>

      {/* giant headline */}
      <div ref={(el) => { layers.current.headline = el; }} className="pointer-events-none absolute inset-0">
        <div ref={dragRig} className="absolute inset-0">
          {[0, 1].map((b) => (
            <div key={b} ref={(el) => { headBufs.current[b] = el; }} className="headline absolute left-1/2 top-[36%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap" />
          ))}
        </div>
      </div>

      {/* midground ingredients */}
      <div ref={(el) => { layers.current.mg = el; }} className="pointer-events-none absolute inset-0">
        {SLOTS.map((slot, i) => slot.depth === "mg" && <SlotEl key={i} i={i} onSlot={registerSlot} onImg={registerImg} />)}
      </div>

      {/* the anchored glass */}
      <div ref={(el) => { layers.current.glass = el; }} className="pointer-events-none absolute inset-0">
        <div ref={entryRig} className="absolute inset-0">
          <div ref={glassRig} className="glass-rig absolute inset-0">
            {[0, 1].map((b) => (
              <div key={b} ref={(el) => { glassBufs.current[b] = el; }} className="glass-buf absolute inset-0">
                <div className="glass-shadow" aria-hidden />
                <div className="glass-caustic" aria-hidden />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={(el) => { glassImgs.current[b] = el; }} className="glass-img" alt="" draggable={false} fetchPriority={b === 0 ? "high" : "auto"} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* foreground ingredients */}
      <div ref={(el) => { layers.current.fg = el; }} className="pointer-events-none absolute inset-0">
        {SLOTS.map((slot, i) => slot.depth === "fg" && <SlotEl key={i} i={i} onSlot={registerSlot} onImg={registerImg} />)}
      </div>

      {/* liquid ribbon that rides over the glass seam */}
      <canvas ref={ribbonRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
      <div ref={proxyRef} className="pointer-events-none absolute h-px w-px opacity-0" aria-hidden />

      {/* ---------- UI ---------- */}
      <div className="hero-ui pointer-events-none absolute inset-0 text-[var(--ink)]">
        {/* Matcha / Coffee tabs */}
        <div data-ui className="pointer-events-auto absolute left-1/2 top-[84px] -translate-x-1/2 md:top-[92px]">
          <div role="tablist" aria-label="Menu category" className="tabs relative flex rounded-full border border-[color-mix(in_srgb,var(--ink)_22%,transparent)] p-1 backdrop-blur-md">
            <span className="tab-pill" style={{ transform: `translateX(${activeCat === "coffee" ? "100%" : "0"})` }} aria-hidden />
            {([["matcha", matchaIdx], ["coffee", coffeeIdx]] as const).map(([cat, idx]) => (
              <button
                key={cat}
                role="tab"
                aria-selected={activeCat === cat}
                className={`tab relative z-10 w-28 rounded-full py-2 text-[11px] font-medium uppercase tracking-[0.28em] transition-colors md:w-32 ${activeCat === cat ? "text-[var(--cream-ui)]" : ""}`}
                onClick={() => activeCat !== cat && runMorph(idx, cat === "coffee" ? 1 : -1)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* product details */}
        <div data-ui className="details pointer-events-auto absolute bottom-[150px] left-5 right-5 md:bottom-[13vh] md:left-[4vw] md:right-auto md:w-[min(360px,28vw)]">
          <p className="line-mask font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--muted)]">
            <span className="detail-line block">
              {String(detail + 1).padStart(2, "0")} / {String(DRINKS.length).padStart(2, "0")} · {d.category} · {d.tagline}
            </span>
          </p>
          <h2 className="line-mask mt-3 font-display text-[clamp(30px,3.4vw,52px)] leading-[0.95] tracking-[-0.02em]">
            <span className="detail-line block">{d.name}</span>
          </h2>
          <p className="line-mask mt-4 hidden text-[14px] leading-relaxed text-[var(--muted)] xl:block">
            <span className="detail-line block">{d.description}</span>
          </p>
          <div className="line-mask mt-5">
            <div className="detail-line flex flex-wrap gap-2">
              {d.notes.map((n) => (
                <span key={n} className="rounded-full border border-[color-mix(in_srgb,var(--ink)_25%,transparent)] px-3 py-1 text-[11px] uppercase tracking-[0.18em]">{n}</span>
              ))}
            </div>
          </div>
          <dl className="line-mask mt-6">
            <div className="detail-line grid grid-cols-4 gap-3 border-t border-[color-mix(in_srgb,var(--ink)_18%,transparent)] pt-4">
              {[["Price", d.price], ["Size", d.size], ["Caffeine", d.caffeine], ["Kcal", d.kcal]].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--muted)]">{k}</dt>
                  <dd className="mt-1 font-display text-[clamp(17px,1.5vw,22px)]">{v}</dd>
                </div>
              ))}
            </div>
          </dl>
          <div className="line-mask mt-6 hidden md:block">
            <div className="detail-line">
              <button
                onClick={() => window.dispatchEvent(new CustomEvent("tpc:scrollto", { detail: "#build" }))}
                className="order-btn group inline-flex items-center gap-3 rounded-full bg-[var(--ink)] py-3 pl-6 pr-3 text-[12px] font-medium uppercase tracking-[0.22em] text-[var(--cream-ui)]"
              >
                Build your own
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--liquid)] text-white transition-transform group-hover:translate-x-1">→</span>
              </button>
            </div>
          </div>
        </div>

        {/* tasting profile */}
        <aside data-ui className="pointer-events-auto absolute bottom-[14vh] right-[4vw] hidden w-[min(250px,19vw)] lg:block">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--muted)]">Tasting profile</p>
          <ul className="mt-4 space-y-4">
            {d.meters.map((m) => (
              <li key={m.label}>
                <div className="line-mask flex justify-between text-[12px] uppercase tracking-[0.18em]">
                  <span className="detail-line block">{m.label}</span>
                  <span className="detail-line block font-mono text-[var(--muted)]">{m.value}/5</span>
                </div>
                <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ink)_14%,transparent)]">
                  <div className="meter-fill h-full origin-left rounded-full bg-[var(--liquid)]" data-v={m.value} style={{ transform: `scaleX(${m.value / 5})` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--muted)]">The build</p>
          <ol className="mt-3 space-y-2">
            {d.build.map((b, i) => (
              <li key={b} className="line-mask text-[14px]">
                <span className="detail-line flex gap-3"><span className="font-mono text-[11px] text-[var(--muted)]">0{i + 1}</span>{b}</span>
              </li>
            ))}
          </ol>
        </aside>

        {/* thumbnails + arrows */}
        <nav data-ui aria-label="Choose a drink" className="pointer-events-auto absolute bottom-4 left-0 right-0 flex items-center justify-center gap-2 px-3 md:bottom-[3.2vh] md:gap-4">
          <button aria-label="Previous drink" onClick={prev} className="arrow-btn shrink-0">←</button>
          <div className="thumbs flex max-w-full items-end gap-1 overflow-x-auto px-1 md:gap-2">
            {DRINKS.map((x, i) => (
              <button
                key={x.slug}
                onClick={() => runMorph(i)}
                aria-label={x.name}
                aria-current={i === active}
                className={`thumb group relative shrink-0 ${i === active ? "is-active" : ""} ${i === coffeeIdx ? "ml-2 md:ml-4" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.thumb} alt="" draggable={false} className="h-full w-full object-contain" />
                <span className="thumb-label">{x.word}</span>
              </button>
            ))}
          </div>
          <button aria-label="Next drink" onClick={next} className="arrow-btn shrink-0">→</button>
        </nav>

        <p className="sr-only" aria-live="polite">{d.name}, {d.price}</p>
      </div>
    </section>
  );
}

function SlotEl({
  i,
  onSlot,
  onImg,
}: {
  i: number;
  onSlot: (i: number, el: HTMLDivElement | null) => void;
  onImg: (i: number, b: number, el: HTMLImageElement | null) => void;
}) {
  const slot = SLOTS[i];
  return (
    <div
      ref={(el) => onSlot(i, el)}
      className={`slot slot-${slot.depth} absolute`}
      style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.size}vmin`, height: `${slot.size}vmin` }}
    >
      {[0, 1].map((b) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={b}
          ref={(el) => onImg(i, b, el)}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
        />
      ))}
    </div>
  );
}
