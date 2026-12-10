"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { DRINKS, mdImage, selectDrink } from "@/data/drinks";

type Opt = { id: string; label: string; color?: string; kcal: number; price: number; caffeine?: number };

const BASES: Opt[] = [
  { id: "matcha", label: "Matcha", color: "#6E9A3C", kcal: 15, price: 5.5, caffeine: 70 },
  { id: "espresso", label: "Espresso", color: "#4A2716", kcal: 5, price: 4.75, caffeine: 130 },
];
const MILKS: Opt[] = [
  { id: "whole", label: "Whole", color: "#F6F0E3", kcal: 150, price: 0 },
  { id: "oat", label: "Oat", color: "#E9D8B8", kcal: 130, price: 0.75 },
  { id: "coconut", label: "Coconut", color: "#FCFAF3", kcal: 90, price: 0.75 },
  { id: "none", label: "No milk", kcal: 0, price: 0 },
];
const FLAVORS: Opt[] = [
  { id: "none", label: "None", kcal: 0, price: 0 },
  { id: "strawberry", label: "Strawberry", color: "#C8323A", kcal: 60, price: 0.75 },
  { id: "mango", label: "Mango", color: "#E9A320", kcal: 70, price: 0.75 },
  { id: "caramel", label: "Caramel", color: "#B0661F", kcal: 90, price: 0.75 },
  { id: "vanilla", label: "Vanilla", color: "#E6D2A0", kcal: 60, price: 0.75 },
  { id: "chocolate", label: "Chocolate", color: "#3B1F12", kcal: 110, price: 0.75 },
];
const ICE = [
  { id: "none", label: "No ice", cubes: 0 },
  { id: "light", label: "Light", cubes: 2 },
  { id: "regular", label: "Regular", cubes: 4 },
  { id: "extra", label: "Extra", cubes: 6 },
];
const SWEET = ["Unsweetened", "Barely", "Balanced", "Sweet", "Extra sweet"];

// glass geometry (SVG units)
const TOP = 70; // liquid surface
const BOTTOM = 410;
const H = BOTTOM - TOP;
const CUBES = [
  { x: 108, y: 92, r: -12 }, { x: 168, y: 84, r: 16 }, { x: 132, y: 140, r: 8 },
  { x: 186, y: 150, r: -20 }, { x: 98, y: 190, r: 22 }, { x: 160, y: 205, r: -6 },
];

type State = { base: string; milk: string; flavor: string; ice: string; sweet: number };
const DEFAULT: State = { base: "matcha", milk: "oat", flavor: "none", ice: "regular", sweet: 1 };

function closest(s: State) {
  const slug =
    s.base === "matcha"
      ? s.flavor === "strawberry" ? "strawberry-matcha" : s.flavor === "mango" ? "mango-matcha" : s.milk === "coconut" ? "coconut-cloud-matcha" : "ceremonial-matcha"
      : s.flavor === "caramel" ? "salted-caramel-latte" : s.flavor === "vanilla" ? "vanilla-sweet-cream" : s.flavor === "chocolate" ? "iced-mocha" : "classic-iced-latte";
  return DRINKS.findIndex((d) => d.slug === slug);
}

function Group({ label, opts, value, onPick }: { label: string; opts: { id: string; label: string; color?: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <fieldset className="border-t border-[#1F3B2C]/15 py-5">
      <legend className="float-left mb-3 w-full font-mono text-[11px] uppercase tracking-[0.28em] text-[#1F3B2C]/60">{label}</legend>
      <div role="radiogroup" aria-label={label} className="clear-both flex flex-wrap gap-2">
        {opts.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onPick(o.id)}
            className={`byo-chip ${value === o.id ? "is-on" : ""}`}
          >
            {o.color && <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: o.color }} aria-hidden />}
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function BuildYourPour() {
  const ref = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [s, setS] = useState<State>(DEFAULT);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");

  const base = BASES.find((b) => b.id === s.base)!;
  const milk = MILKS.find((m) => m.id === s.milk)!;
  const flavor = FLAVORS.find((f) => f.id === s.flavor)!;
  const ice = ICE.find((i) => i.id === s.ice)!;

  // layer stack, bottom to top, as fractions of the liquid column
  const layers = useMemo(() => {
    const syrup = s.sweet * 0.025;
    const fl = flavor.id === "none" ? 0 : 0.2;
    const mk = milk.id === "none" ? 0 : 0.42;
    const bs = 1 - syrup - fl - mk;
    return { syrup, flavor: fl, milk: mk, base: bs };
  }, [s.sweet, flavor.id, milk.id]);

  const name = useMemo(() => {
    const parts = [ice.cubes ? "Iced" : "Hot-pour", milk.id !== "none" ? milk.label : "", flavor.id !== "none" ? flavor.label : "", base.label];
    const tail = milk.id !== "none" ? "Latte" : base.id === "espresso" ? "Americano" : "& Water";
    return [...parts.filter(Boolean), tail].join(" ").replace("Hot-pour ", "");
  }, [ice.cubes, milk, flavor, base]);

  const kcal = base.kcal + milk.kcal + flavor.kcal + s.sweet * 20;
  const price = base.price + milk.price + flavor.price;
  const sig = closest(s);

  // animate the SVG layers whenever the build changes
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dur = reduced ? 0 : 0.9;
    let y = BOTTOM;
    const place = (sel: string, frac: number, color?: string) => {
      const h = frac * H;
      y -= h;
      const vars: gsap.TweenVars = { attr: { y, height: Math.max(h, 0) }, duration: dur, ease: "power3.inOut", overwrite: "auto" };
      if (color) vars.fill = color;
      gsap.to(svg.querySelector(sel), vars);
      return y;
    };
    place(".l-syrup", layers.syrup);
    place(".l-flavor", layers.flavor, flavor.color);
    const milkTop = place(".l-milk", layers.milk, milk.color);
    place(".l-base", layers.base, base.color);
    // marbling sits at the milk/base boundary and only exists when both are present
    gsap.to(svg.querySelector(".l-marble"), { y: milkTop - 260, opacity: milk.id === "none" ? 0 : 0.85, duration: dur, ease: "power3.inOut", overwrite: "auto" });
    gsap.to(svg.querySelectorAll(".l-marble path"), { stroke: base.color, duration: dur, overwrite: "auto" });
    gsap.to(svg.querySelector(".l-wisp"), { y: BOTTOM - (layers.syrup + layers.flavor) * H - 330, opacity: flavor.id === "none" || milk.id === "none" ? 0 : 0.8, duration: dur, overwrite: "auto" });
    gsap.to(svg.querySelectorAll(".l-wisp path"), { stroke: flavor.color ?? "#000", duration: dur, overwrite: "auto" });
    gsap.to(svg.querySelector(".l-surface"), { fill: base.color, duration: dur, overwrite: "auto" });
    svg.querySelectorAll<SVGGElement>(".cube").forEach((c, i) => {
      const on = i < ice.cubes;
      gsap.to(c, { opacity: on ? 1 : 0, y: on ? 0 : -60, duration: reduced ? 0 : 0.6, ease: on ? "back.out(1.6)" : "power2.in", delay: reduced ? 0 : on ? i * 0.06 : 0, overwrite: "auto" });
    });
    svg.querySelectorAll<SVGCircleElement>(".drop").forEach((d, i) => {
      gsap.to(d, { opacity: i < s.sweet ? 1 : 0, scale: i < s.sweet ? 1 : 0.3, transformOrigin: "50% 50%", duration: 0.4, overwrite: "auto" });
    });
  }, [layers, base.color, milk.color, milk.id, flavor.color, flavor.id, ice.cubes, s.sweet]);

  // gentle surface sway, paused while offscreen
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sway = gsap.to(svgRef.current!.querySelector(".l-surface"), { attr: { d: "M40 70 Q100 62 150 70 T260 70 V84 H40 Z" }, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true });
    const st = ScrollTrigger.create({ trigger: ref.current, start: "top bottom", end: "bottom top", onToggle: (self) => (self.isActive ? sway.play() : sway.pause()) });
    return () => {
      sway.kill();
      st.kill();
    };
  }, []);

  const copy = async () => {
    const text = `${name} — ${base.label} base, ${milk.label.toLowerCase()} milk, ${flavor.id === "none" ? "no flavour" : flavor.label.toLowerCase()}, ${ice.label.toLowerCase()} ice, ${SWEET[s.sweet].toLowerCase()}.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    window.setTimeout(() => setCopied(""), 2200);
  };

  const sigDrink = DRINKS[sig];

  return (
    <section ref={ref} id="build" className="relative bg-[#EDE3D1] text-[#1F3B2C]">
      <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        {/* preview: sticky on both layouts, compact strip on mobile */}
        <div className="sticky top-0 z-10 flex h-[46svh] items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_60%,#F7F1E6,#E2D5BE)] md:h-[100svh] md:items-center">
          <p className="absolute left-5 top-20 font-mono text-[10px] uppercase tracking-[0.3em] opacity-60 md:left-[4vw] md:top-28 md:text-[11px]">Live preview · to scale</p>
          <svg ref={svgRef} viewBox="0 0 300 440" className="relative h-[36svh] w-auto md:h-[70svh]" role="img" aria-label={`Preview of ${name}`}>
            <defs>
              <clipPath id="byo-inner">
                <path d="M48 40 L252 40 L232 408 Q230 414 222 414 L78 414 Q70 414 68 408 Z" />
              </clipPath>
              <linearGradient id="byo-glass" x1="0" x2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
                <stop offset="0.18" stopColor="#fff" stopOpacity="0.08" />
                <stop offset="0.8" stopColor="#fff" stopOpacity="0.04" />
                <stop offset="1" stopColor="#fff" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <ellipse cx="150" cy="424" rx="96" ry="10" fill="#2a1a10" opacity="0.18" />
            <g clipPath="url(#byo-inner)">
              <rect className="l-base" x="0" width="300" y={BOTTOM} height="0" />
              <rect className="l-milk" x="0" width="300" y={BOTTOM} height="0" />
              <rect className="l-flavor" x="0" width="300" y={BOTTOM} height="0" />
              <rect className="l-syrup" x="0" width="300" y={BOTTOM} height="0" fill="#C98A2E" />
              {/* marbling where the base meets the milk */}
              <g className="l-marble" opacity="0" fill="none" strokeLinecap="round">
                <path d="M40 262 C80 290 110 238 150 270 S220 300 262 258" strokeWidth="10" opacity="0.8" />
                <path d="M60 290 C100 320 130 270 170 300 S230 320 250 296" strokeWidth="5" opacity="0.55" />
                <path d="M70 318 C110 340 140 300 190 330" strokeWidth="3" opacity="0.4" />
              </g>
              <g className="l-wisp" opacity="0" fill="none" strokeLinecap="round">
                <path d="M50 330 C90 312 120 350 160 326 S230 312 260 334" strokeWidth="7" opacity="0.7" />
              </g>
              <path className="l-surface" d="M40 70 Q100 78 150 70 T260 70 V84 H40 Z" opacity="0.6" />
              {CUBES.map((c, i) => (
                <g key={i} className="cube" opacity="0" transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
                  <rect x="-22" y="-22" width="44" height="44" rx="9" fill="#ffffff" fillOpacity="0.32" stroke="#1F3B2C" strokeOpacity="0.18" strokeWidth="3" />
                  <rect x="-20" y="-20" width="40" height="40" rx="8" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.6" />
                  <path d="M-14 -12 L8 -14" stroke="#fff" strokeOpacity="0.9" strokeWidth="2" strokeLinecap="round" />
                </g>
              ))}
            </g>
            {/* the glass itself */}
            <path d="M40 30 L260 30 L238 412 Q236 422 224 422 L76 422 Q64 422 62 412 Z" fill="url(#byo-glass)" stroke="#1F3B2C" strokeOpacity="0.28" strokeWidth="2" />
            <path d="M58 52 L74 396" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
            {/* sweetness: one drop per pump */}
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} className="drop" cx={276} cy={300 - i * 22} r="7" fill="#C98A2E" opacity="0" />
            ))}
          </svg>
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between md:bottom-10 md:left-[4vw] md:right-[4vw]">
            <div>
              <p className="font-display text-[clamp(20px,2.4vw,34px)] leading-tight tracking-[-0.02em]" aria-live="polite">{name}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] opacity-60 md:text-[11px]">16 oz · {SWEET[s.sweet]}</p>
            </div>
            <dl className="flex gap-4 text-right md:gap-6">
              {[["Price", `$${price.toFixed(2)}`], ["Kcal", `~${kcal}`], ["Caffeine", `${base.caffeine} mg`]].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.22em] opacity-60 md:text-[10px]">{k}</dt>
                  <dd className="font-display text-[18px] md:text-[24px]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* controls */}
        <div className="px-5 pb-20 pt-10 md:px-[4vw] md:pb-28 md:pt-32">
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] opacity-70">Build your own pour</p>
          <h2 className="mt-3 font-display text-[clamp(44px,6vw,96px)] leading-[0.86] tracking-[-0.045em]">
            Your glass,<br /><em className="italic">your layers.</em>
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed opacity-75">
            Every choice changes the preview exactly: layers stack in the order we pour them, ice is counted cube by cube, and each pump of syrup is a drop.
          </p>

          <div className="mt-8">
            <Group label="Base" opts={BASES} value={s.base} onPick={(base) => setS({ ...s, base })} />
            <Group label="Milk" opts={MILKS} value={s.milk} onPick={(milk) => setS({ ...s, milk })} />
            <Group label="Flavor" opts={FLAVORS} value={s.flavor} onPick={(flavor) => setS({ ...s, flavor })} />
            <Group label="Ice" opts={ICE} value={s.ice} onPick={(ice) => setS({ ...s, ice })} />
            <fieldset className="border-t border-[#1F3B2C]/15 py-5">
              <legend className="float-left mb-3 flex w-full justify-between font-mono text-[11px] uppercase tracking-[0.28em] text-[#1F3B2C]/60">
                <span>Sweetness</span>
                <span>{SWEET[s.sweet]} · {s.sweet} pump{s.sweet === 1 ? "" : "s"}</span>
              </legend>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={s.sweet}
                onChange={(e) => setS({ ...s, sweet: Number(e.target.value) })}
                aria-label="Sweetness"
                aria-valuetext={SWEET[s.sweet]}
                className="byo-range clear-both w-full"
              />
            </fieldset>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#1F3B2C]/15 pt-6">
            <button onClick={copy} className="rounded-full bg-[#1F3B2C] px-6 py-3 text-[12px] font-medium uppercase tracking-[0.22em] text-[#F3EBDD] transition-transform hover:-translate-y-0.5">
              {copied === "ok" ? "Copied to clipboard" : copied === "fail" ? "Copy unavailable" : "Copy my order"}
            </button>
            <button onClick={() => setS(DEFAULT)} className="rounded-full border border-[#1F3B2C]/30 px-6 py-3 text-[12px] font-medium uppercase tracking-[0.22em] transition-colors hover:bg-[#1F3B2C]/5">
              Reset
            </button>
          </div>
          <p className="mt-3 text-[12px] opacity-60">Price and calories are estimates for a 16 oz pour. Read your order out at the bar — there is no online checkout.</p>

          <button onClick={() => selectDrink(sig)} className="group mt-8 flex w-full items-center gap-4 rounded-[24px] p-4 text-left transition-transform hover:-translate-y-0.5" style={{ background: sigDrink.palette.bgA }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mdImage(sigDrink).replace("drinks/", "thumbs/").replace("-md", "")} alt="" loading="lazy" className="h-16 w-12 object-contain" />
            <span className="flex-1">
              <span className="block font-mono text-[10px] uppercase tracking-[0.25em] opacity-60">Closest signature</span>
              <span className="block font-display text-[22px] leading-tight">{sigDrink.name}</span>
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70 transition-transform group-hover:translate-x-1">See it →</span>
          </button>
        </div>
      </div>
    </section>
  );
}
