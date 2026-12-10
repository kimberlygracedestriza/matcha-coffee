"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { DRINKS, MQ, mdImage, selectDrink } from "@/data/drinks";

/** Choose Your Craving: the full menu, wired to the hero carousel. */
export default function CravingMenu() {
  const ref = useRef<HTMLElement>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [hover, setHover] = useState(0);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onActive = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      setHeroIdx(i);
      setHover(i);
    };
    window.addEventListener("tpc:active", onActive);
    return () => window.removeEventListener("tpc:active", onActive);
  }, []);

  useEffect(() => {
    const root = ref.current!;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(root.querySelectorAll(".cm-word"), {
        yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.08,
        scrollTrigger: { trigger: root.querySelector(".cm-title"), start: "top 85%" },
      });
      gsap.utils.toArray<HTMLElement>(".cm-row, .cm-card", root).forEach((el) =>
        gsap.from(el, { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 94%" } }),
      );
      // marquee only runs while visible
      const marquee = gsap.to(root.querySelector(".cm-marquee"), { xPercent: -50, duration: 30, ease: "none", repeat: -1, paused: true });
      gsap.timeline({ scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? marquee.play() : marquee.pause()) } });
    });
    mm.add(MQ.desktop, () => {
      // the preview drink drifts slightly as the list scrolls
      gsap.fromTo(previewRef.current, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } });
    });
    return () => mm.revert();
  }, []);

  // swap the preview with a short liquid rise
  const shown = useRef(0);
  useEffect(() => {
    if (hover === shown.current || !previewRef.current) return;
    shown.current = hover;
    const imgs = previewRef.current.querySelectorAll<HTMLElement>(".cm-prev");
    imgs.forEach((el, i) => {
      if (i === hover) gsap.fromTo(el, { clipPath: "inset(100% 0 0 0)", scale: 1.06 }, { clipPath: "inset(0% 0 0 0)", scale: 1, duration: 0.7, ease: "expo.out", overwrite: true });
      else gsap.to(el, { clipPath: "inset(0 0 100% 0)", duration: 0.5, ease: "power3.inOut", overwrite: true });
    });
    gsap.to(previewRef.current, { "--cm-bg": DRINKS[hover].palette.bgB, duration: 0.6 });
  }, [hover]);

  const groups = [
    { cat: "matcha", title: "Matcha", sub: "Stone-ground, whisked to order" },
    { cat: "coffee", title: "Coffee", sub: "House espresso, pulled to order" },
  ] as const;

  return (
    <section ref={ref} id="craving" className="relative bg-[#F3EBDD] text-[#1F3B2C]">
      <div className="overflow-hidden border-y border-[#1F3B2C]/15 py-4" aria-hidden>
        <div className="cm-marquee flex w-max whitespace-nowrap font-display text-[clamp(22px,2.4vw,34px)] italic">
          {[0, 1].map((k) => (
            <span key={k} className="flex gap-10 pr-10">
              {["Whisked to order", "✦", "Poured from height", "✦", "Never stirred", "✦", "Eight signature pours", "✦", "Matcha & coffee", "✦"].map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="px-5 pb-24 pt-16 md:px-[4vw] md:pb-32 md:pt-28">
        <div className="cm-title flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-[clamp(56px,11vw,190px)] leading-[0.82] tracking-[-0.05em]">
            <span className="block overflow-hidden"><span className="cm-word block">Choose your</span></span>
            <span className="block overflow-hidden"><span className="cm-word block italic">craving</span></span>
          </h2>
          <p className="max-w-sm text-[15px] leading-relaxed text-[#1F3B2C]/75 md:text-[16px]">
            Eight pours across two rituals. Tap any drink to pour it into the hero above.
          </p>
        </div>

        {/* mobile: art-directed swipe cards */}
        <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4 md:hidden" role="list">
          {DRINKS.map((d, i) => (
            <button
              key={d.slug}
              role="listitem"
              onClick={() => selectDrink(i)}
              className={`cm-card relative flex h-[440px] w-[74vw] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[28px] p-5 text-left ${i === heroIdx ? "ring-2 ring-[#1F3B2C]" : ""}`}
              style={{ background: `linear-gradient(170deg, ${d.palette.bgA}, ${d.palette.bgB})`, color: d.palette.ink }}
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.28em] opacity-70">{String(i + 1).padStart(2, "0")} · {d.category}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mdImage(d)} alt="" loading="lazy" decoding="async" className="pointer-events-none absolute -right-6 bottom-16 h-[300px] w-auto drop-shadow-[0_20px_20px_rgba(30,20,10,0.25)]" />
              <span className="relative">
                <span className="block font-display text-[30px] leading-[0.95] tracking-[-0.02em]">{d.name}</span>
                <span className="mt-2 flex items-center justify-between text-[13px]">
                  <span className="opacity-75">{d.notes.join(" · ")}</span>
                  <span className="font-display text-[20px]">{d.price}</span>
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* desktop: editorial list + sticky preview */}
        <div className="mt-20 hidden gap-[4vw] md:grid md:grid-cols-[1fr_minmax(260px,32vw)]">
          <div className="space-y-16">
            {groups.map((g) => (
              <div key={g.cat}>
                <div className="flex items-baseline justify-between border-b border-[#1F3B2C] pb-4">
                  <h3 className="font-display text-[clamp(32px,3.2vw,48px)] tracking-[-0.02em]">{g.title}</h3>
                  <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#1F3B2C]/60">{g.sub}</span>
                </div>
                <ul>
                  {DRINKS.map((d, i) =>
                    d.category !== g.cat ? null : (
                      <li key={d.slug}>
                        <button
                          className={`cm-row menu-row group relative flex w-full items-center gap-6 overflow-hidden border-b border-[#1F3B2C]/15 py-6 text-left ${i === heroIdx ? "is-current" : ""}`}
                          style={{ "--row": d.palette.liquid } as React.CSSProperties}
                          onMouseEnter={() => setHover(i)}
                          onFocus={() => setHover(i)}
                          onClick={() => selectDrink(i)}
                          aria-label={`Pour ${d.name} into the hero`}
                        >
                          <span className="menu-row-fill" aria-hidden />
                          <span className="relative w-8 font-mono text-[11px] opacity-60">{String(i + 1).padStart(2, "0")}</span>
                          <span className="relative flex-1">
                            <span className="block font-display text-[clamp(28px,3.4vw,56px)] leading-none tracking-[-0.025em]">
                              {d.name}
                              {i === heroIdx && <span className="ml-3 align-middle font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">· in the hero</span>}
                            </span>
                            <span className="mt-2 block text-[13px] opacity-70">{d.notes.join(" · ")} — {d.build.join(", ").toLowerCase()}</span>
                          </span>
                          <span className="relative hidden font-mono text-[11px] uppercase tracking-[0.2em] opacity-70 lg:block">{d.caffeine}</span>
                          <span className="relative font-display text-[clamp(20px,1.8vw,28px)]">{d.price}</span>
                        </button>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ))}
          </div>
          <div className="relative">
            <div ref={previewRef} className="cm-preview sticky top-[14vh] aspect-[3/4] overflow-hidden rounded-[36px]" style={{ "--cm-bg": DRINKS[0].palette.bgB } as React.CSSProperties}>
              {DRINKS.map((d, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={d.slug}
                  src={mdImage(d)}
                  alt={i === hover ? d.name : ""}
                  loading="lazy"
                  decoding="async"
                  className="cm-prev absolute inset-x-0 bottom-[4%] mx-auto h-[88%] w-auto drop-shadow-[0_30px_30px_rgba(30,20,10,0.28)]"
                  style={{ clipPath: i === 0 ? "inset(0 0 0 0)" : "inset(0 0 100% 0)" }}
                />
              ))}
              <div className="absolute left-6 top-6 font-mono text-[11px] uppercase tracking-[0.28em]">{DRINKS[hover].tagline}</div>
              <div className="absolute bottom-6 right-6 rounded-full bg-[#F3EBDD]/80 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] backdrop-blur">
                {DRINKS[hover].kcal} kcal · {DRINKS[hover].size}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
