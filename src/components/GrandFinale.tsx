"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { DRINKS, MQ, mdImage, scrollToId, selectDrink } from "@/data/drinks";

const DESK = {
  green: "M-80 760 C 220 860, 360 520, 560 600 S 720 520, 800 450",
  espresso: "M1680 760 C 1380 860, 1240 520, 1040 600 S 880 520, 800 450",
  // matcha stands on the green ribbon, coffee on the espresso ribbon (x/y in % of the stage, bottom anchored)
  slots: [
    { x: 7, y: 90 }, { x: 18, y: 85 }, { x: 29, y: 72 }, { x: 40, y: 64 },
    { x: 60, y: 64 }, { x: 71, y: 72 }, { x: 82, y: 85 }, { x: 93, y: 90 },
  ],
};
const MOB = {
  green: "M-40 60 C 160 40, 380 160, 260 300 S 120 380, 200 420",
  espresso: "M440 780 C 240 800, 20 660, 140 540 S 280 460, 200 420",
  slots: [
    { x: 14, y: 30 }, { x: 38, y: 26 }, { x: 62, y: 24 }, { x: 86, y: 22 },
    { x: 14, y: 92 }, { x: 38, y: 90 }, { x: 62, y: 88 }, { x: 86, y: 86 },
  ],
};

function Ribbons({ paths, viewBox, className, id }: { paths: { green: string; espresso: string }; viewBox: string; className: string; id: string }) {
  return (
    <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`gf-g-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#4F7A2A" />
          <stop offset="1" stopColor="#8DB255" />
        </linearGradient>
        <linearGradient id={`gf-e-${id}`} x1="1" x2="0">
          <stop offset="0" stopColor="#2B160D" />
          <stop offset="1" stopColor="#7A4A2A" />
        </linearGradient>
      </defs>
      {(["green", "espresso"] as const).map((k) => (
        <g key={k} className={`gf-ribbon gf-${k}`}>
          <path d={paths[k]} pathLength={1} fill="none" stroke="rgba(30,20,10,0.18)" strokeWidth="78" strokeLinecap="round" transform="translate(0 18)" className="gf-stroke" style={{ filter: "blur(10px)" }} />
          <path d={paths[k]} pathLength={1} fill="none" stroke={`url(#gf-${k === "green" ? "g" : "e"}-${id})`} strokeWidth="70" strokeLinecap="round" className="gf-stroke" />
          <path d={paths[k]} pathLength={1} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" transform="translate(0 -18)" className="gf-stroke" />
          <path d={paths[k]} pathLength={1} fill="none" stroke={k === "green" ? "#F6F1E4" : "#C89A6E"} strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" transform="translate(0 26)" className="gf-stroke" />
        </g>
      ))}
    </svg>
  );
}

export default function GrandFinale() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    const build = (mobile: boolean) => {
      const scope = mobile ? ".gf-mob" : ".gf-desk";
      const strokes = q(`${scope} .gf-stroke`);
      gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 0.82 });
      const drinks = q(`${scope} .gf-drink`);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: "top top", end: mobile ? "+=150%" : "+=200%", pin: true, scrub: 0.7, anticipatePin: 1 },
      });
      tl.to(q(`${scope} .gf-green .gf-stroke`), { strokeDashoffset: 0, duration: 0.6 }, 0)
        .to(q(`${scope} .gf-espresso .gf-stroke`), { strokeDashoffset: 0, duration: 0.6 }, 0)
        .fromTo(drinks, { yPercent: 40, opacity: 0, scale: 0.85 }, {
          yPercent: 0, opacity: 1, scale: 1, duration: 0.25, ease: "power2.out",
          // matcha rises left to right, coffee right to left, both converging on the meeting point
          stagger: { each: 0.05, from: "edges" },
        }, 0)
        .fromTo(q(".gf-meet"), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.18, ease: "back.out(2)" }, 0.6)
        .fromTo(q(".gf-word"), { yPercent: 110 }, { yPercent: 0, duration: 0.2, stagger: 0.05, ease: "power3.out" }, 0.62)
        .fromTo(q(".gf-cta"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.15 }, 0.8)
        .to({}, { duration: 0.1 });
    };
    mm.add(MQ.desktop, () => build(false));
    mm.add(MQ.mobile, () => build(true));
    return () => mm.revert();
  }, []);

  const drinksLayer = (slots: { x: number; y: number }[], cls: string, h: string) => (
    <div className={`pointer-events-none absolute inset-0 ${cls}`}>
      {DRINKS.map((d, i) => (
        <button
          key={d.slug}
          onClick={() => selectDrink(i)}
          aria-label={`Pour ${d.name} in the hero`}
          className="gf-drink pointer-events-auto absolute -translate-x-1/2 -translate-y-full transition-transform duration-500 hover:-translate-y-[104%]"
          style={{ left: `${slots[i].x}%`, top: `${slots[i].y}%` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mdImage(d)} alt="" loading="lazy" decoding="async" className={`${h} w-auto drop-shadow-[0_24px_22px_rgba(30,20,10,0.3)]`} />
        </button>
      ))}
    </div>
  );

  return (
    <section ref={ref} id="finale" className="relative h-[100svh] overflow-hidden bg-[radial-gradient(ellipse_at_50%_50%,#F7F0E2,#E4D6BE)] text-[#1F3B2C]" aria-label="Grand finale">
      <div className="gf-desk absolute inset-0 hidden md:block">
        <Ribbons id="desk" paths={DESK} viewBox="0 0 1600 900" className="absolute inset-0 h-full w-full" />
        {drinksLayer(DESK.slots, "", "h-[26svh]")}
      </div>
      <div className="gf-mob absolute inset-0 md:hidden">
        <Ribbons id="mob" paths={MOB} viewBox="0 0 400 840" className="absolute inset-0 h-full w-full" />
        {drinksLayer(MOB.slots, "", "h-[17svh]")}
      </div>

      <div className="pointer-events-none absolute left-5 top-20 md:left-[4vw] md:top-28">
        <p className="font-mono text-[11px] uppercase tracking-[0.35em] opacity-70">Grand finale</p>
        <p className="mt-2 max-w-[18ch] font-display text-[clamp(22px,2.2vw,32px)] italic leading-tight">Eight pours, one ribbon of green, one of espresso.</p>
      </div>

      {/* the meeting point */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center text-center">
        <span className="gf-meet absolute h-[44vmin] w-[44vmin] rounded-full bg-[#F3EBDD] shadow-[0_30px_80px_rgba(30,20,10,0.25)]" aria-hidden />
        <h2 className="relative font-display text-[clamp(40px,6.4vw,110px)] leading-[0.88] tracking-[-0.045em]">
          <span className="block overflow-hidden"><span className="gf-word block">Two rituals.</span></span>
          <span className="block overflow-hidden"><span className="gf-word block italic text-[#3B2418]">One club.</span></span>
        </h2>
        <div className="gf-cta pointer-events-auto relative mt-6 flex gap-2">
          <button onClick={() => scrollToId("#top")} className="rounded-full bg-[#1F3B2C] px-5 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#F3EBDD]">Back to the pour</button>
          <button onClick={() => scrollToId("#build")} className="rounded-full border border-[#1F3B2C]/30 px-5 py-3 text-[11px] font-medium uppercase tracking-[0.22em]">Build yours</button>
        </div>
      </div>
    </section>
  );
}
