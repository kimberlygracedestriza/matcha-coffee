"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { clipPolygon } from "@/lib/liquid";
import { DRINKS, mdImage, selectDrink, type Drink } from "@/data/drinks";

type Mood = { id: string; label: string; line: string; score: (d: Drink) => number };

const m = (d: Drink, label: string) => d.meters.find((x) => x.label === label)?.value ?? 0;
const caf = (d: Drink) => parseInt(d.caffeine, 10);
const fruity = (d: Drink) => (["strawberry-matcha", "mango-matcha"].includes(d.slug) ? 1 : 0);

const MOODS: Mood[] = [
  { id: "wake", label: "Wake me up", line: "Most caffeine and the boldest intensity.", score: (d) => caf(d) / 30 + m(d, "Intensity") },
  { id: "slow", label: "Slow morning", line: "Gentle intensity, low sweetness, easy to sip.", score: (d) => 6 - m(d, "Intensity") + (3 - m(d, "Sweetness")) * 0.6 },
  { id: "sweet", label: "Something sweet", line: "The sweetest pours on the board.", score: (d) => m(d, "Sweetness") * 1.5 + parseInt(d.kcal, 10) / 120 },
  { id: "fruity", label: "Bright & fruity", line: "Fruit-forward, fresh and lifted.", score: (d) => fruity(d) * 5 + (d.category === "matcha" ? 1 : 0) },
  { id: "rich", label: "Rich & indulgent", line: "Full body and dessert-level depth.", score: (d) => m(d, "Body") * 1.4 + m(d, "Sweetness") * 0.5 },
  { id: "green", label: "Clean & green", line: "Matcha-led, light on sugar.", score: (d) => (d.category === "matcha" ? 4 : 0) + (4 - m(d, "Sweetness")) },
];

export default function PickYourMood() {
  const [mood, setMood] = useState<Mood>(MOODS[0]);
  const ranked = useMemo(
    () => DRINKS.map((d, i) => ({ d, i, s: mood.score(d) })).sort((a, b) => b.s - a.s),
    [mood],
  );
  const top = ranked[0];
  const ref = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const first = useRef(true);

  // liquid wash in the new drink's colour; a new pick cancels the old one
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tlRef.current?.kill();
    const w = washRef.current!;
    const st = { t: 0 };
    w.style.background = top.d.palette.liquid;
    tlRef.current = gsap
      .timeline()
      .to(st, { t: 1, duration: 0.9, ease: "none", onUpdate: () => (w.style.clipPath = clipPolygon(1, 1, st.t, st.t * 3, false)) }, 0)
      .fromTo(cardRef.current!.querySelectorAll(".pm-in"), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out", stagger: 0.05 }, 0.25)
      .fromTo(cardRef.current!.querySelector(".pm-img"), { yPercent: 12, rotation: 6, opacity: 0 }, { yPercent: 0, rotation: 0, opacity: 1, duration: 1, ease: "expo.out" }, 0.2);
  }, [top.d]);

  useEffect(() => () => void tlRef.current?.kill(), []);

  return (
    <section ref={ref} id="mood" className="relative bg-[#F3EBDD] px-5 py-24 text-[#1F3B2C] md:px-[4vw] md:py-36">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="font-display text-[clamp(54px,9vw,160px)] leading-[0.84] tracking-[-0.05em]">
          Pick your<br /><em className="italic">mood</em>
        </h2>
        <p className="max-w-sm text-[15px] leading-relaxed opacity-75">Tell us how today feels. We rank all eight pours by caffeine, sweetness, body and intensity, and show you why.</p>
      </div>

      <div role="radiogroup" aria-label="Mood" className="-mx-5 mt-10 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0">
        {MOODS.map((x) => (
          <button key={x.id} role="radio" aria-checked={mood.id === x.id} onClick={() => setMood(x)} className={`byo-chip shrink-0 !px-5 !py-3 !text-[13px] ${mood.id === x.id ? "is-on" : ""}`}>
            {x.label}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div ref={cardRef} className="relative min-h-[520px] overflow-hidden rounded-[32px] p-6 md:min-h-[560px] md:p-10" style={{ background: `linear-gradient(160deg, ${top.d.palette.bgA}, ${top.d.palette.bgB})`, color: top.d.palette.ink }} aria-live="polite">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mdImage(top.d)} alt={top.d.name} loading="lazy" decoding="async" className="pm-img pointer-events-none absolute bottom-0 right-[-8%] h-[64%] w-auto drop-shadow-[0_30px_30px_rgba(30,20,10,0.3)] md:right-[4%] md:h-[92%]" />
          <div className="relative max-w-[min(360px,62%)]">
            <p className="pm-in font-mono text-[11px] uppercase tracking-[0.3em] opacity-70">Our pick · {mood.label}</p>
            <h3 className="pm-in mt-3 font-display text-[clamp(40px,5vw,78px)] leading-[0.9] tracking-[-0.03em]">{top.d.name}</h3>
            <p className="pm-in mt-4 text-[15px] leading-relaxed opacity-80">{mood.line}</p>
            <ul className="pm-in mt-6 space-y-1.5 font-mono text-[11px] uppercase tracking-[0.2em]">
              <li>Caffeine · {top.d.caffeine}</li>
              {top.d.meters.map((x) => (
                <li key={x.label}>{x.label} · {x.value}/5</li>
              ))}
            </ul>
            <button onClick={() => selectDrink(top.i)} className="pm-in mt-8 rounded-full px-6 py-3 text-[12px] font-medium uppercase tracking-[0.22em]" style={{ background: top.d.palette.ink, color: top.d.palette.ink.toUpperCase() === "#F3EBDD" ? "#2B160D" : "#F3EBDD" }}>
              Pour it in the hero
            </button>
          </div>
          <div ref={washRef} className="pointer-events-none absolute inset-0" style={{ clipPath: "polygon(0 0,0 0,0 0)" }} aria-hidden />
        </div>

        <div className="grid gap-4">
          {ranked.slice(1, 3).map((r, k) => (
            <button key={r.d.slug} onClick={() => selectDrink(r.i)} className="group relative flex items-center gap-4 overflow-hidden rounded-[24px] border border-[#1F3B2C]/15 p-5 text-left transition-colors hover:bg-white/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.d.thumb} alt="" loading="lazy" className="h-24 w-16 object-contain transition-transform duration-500 group-hover:-rotate-6" />
              <span className="flex-1">
                <span className="block font-mono text-[10px] uppercase tracking-[0.25em] opacity-60">Runner-up {k + 1}</span>
                <span className="block font-display text-[26px] leading-tight">{r.d.name}</span>
                <span className="block text-[13px] opacity-70">{r.d.notes.join(" · ")} · {r.d.caffeine}</span>
              </span>
              <span className="font-display text-[20px]">{r.d.price}</span>
            </button>
          ))}
          <p className="px-1 text-[12px] opacity-60">Rankings are computed live from each drink&apos;s tasting profile.</p>
        </div>
      </div>
    </section>
  );
}
