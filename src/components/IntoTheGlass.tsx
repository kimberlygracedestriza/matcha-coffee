"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { clipPolygon } from "@/lib/liquid";
import { MQ } from "@/data/drinks";

/**
 * Into the Glass: a scroll-scrubbed macro dive. The camera pushes into the
 * matcha glass, the real marbling fills the frame, then an espresso current
 * sweeps across and cream floods in to hand over to the menu.
 */
export default function IntoTheGlass() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();

    const build = (mobile: boolean) => {
      const glass = q(".itg-glass")[0];
      const matcha = q(".itg-matcha")[0] as HTMLElement;
      const espresso = q(".itg-espresso")[0] as HTMLElement;
      const cream = q(".itg-cream")[0] as HTMLElement;
      const state = { m: 0, e: 0, c: 0 };
      const paint = () => {
        // liquid fronts reuse the hero's maths; scroll position drives their clock
        matcha.style.clipPath = `circle(${(state.m * 95).toFixed(2)}% at 50% ${mobile ? 52 : 58}%)`;
        espresso.style.clipPath = state.e <= 0 ? "polygon(0 0,0 0,0 0)" : state.e >= 1 ? "none" : clipPolygon(0, 1, state.e, state.e * 3, true);
        cream.style.clipPath = state.c <= 0 ? "polygon(0 0,0 0,0 0)" : state.c >= 1 ? "none" : clipPolygon(1, 1, state.c, state.c * 3, true);
      };
      paint();
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: "top top", end: mobile ? "+=170%" : "+=240%", pin: true, scrub: 0.6, anticipatePin: 1 },
        onUpdate: paint,
      });
      tl.fromTo(glass, { scale: 1, yPercent: 0 }, { scale: mobile ? 5 : 6.5, yPercent: mobile ? 6 : 10, duration: 0.42, ease: "power2.in" }, 0)
        .fromTo(q(".itg-line-a"), { yPercent: 0, opacity: 1 }, { yPercent: -120, opacity: 0, duration: 0.18, stagger: 0.03 }, 0.06)
        .to(state, { m: 1, duration: 0.24, ease: "power2.inOut" }, 0.22)
        .fromTo(matcha.querySelector("img"), { scale: 1.6 }, { scale: 1.05, duration: 0.5 }, 0.22)
        .fromTo(q(".itg-line-b"), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.12, stagger: 0.03 }, 0.36)
        .to(q(".itg-line-b"), { yPercent: -120, opacity: 0, duration: 0.1, stagger: 0.03 }, 0.55)
        .to(state, { e: 1, duration: 0.24 }, 0.52)
        .fromTo(espresso.querySelector("img"), { scale: 1.3, xPercent: 6 }, { scale: 1.05, xPercent: 0, duration: 0.36 }, 0.52)
        .fromTo(q(".itg-line-c"), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.1, stagger: 0.03 }, 0.66)
        .to(q(".itg-line-c"), { yPercent: -120, opacity: 0, duration: 0.08, stagger: 0.02 }, 0.84)
        .to(state, { c: 1, duration: 0.16 }, 0.84);
    };

    mm.add(MQ.desktop, () => build(false));
    mm.add(MQ.mobile, () => build(true));
    return () => mm.revert();
  }, []);

  const line = (cls: string, text: React.ReactNode, extra = "") => (
    <span className="block overflow-hidden pb-[0.06em]">
      <span className={`${cls} block ${extra}`}>{text}</span>
    </span>
  );

  return (
    <section ref={ref} id="into" className="itg relative h-[100svh] overflow-hidden bg-[#F3EBDD] text-[#1F3B2C]" aria-label="Into the glass">
      {/* the glass we dive into */}
      <div className="itg-glass absolute inset-0 origin-[50%_62%] will-change-transform md:origin-[50%_66%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/drinks/ceremonial-matcha-md.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute left-1/2 top-[53%] h-[60svh] w-auto max-w-none -translate-x-[45%] -translate-y-1/2 drop-shadow-[0_40px_40px_rgba(30,20,10,0.22)] md:top-1/2 md:h-[78svh]"
        />
      </div>

      {/* macro matcha marbling (real crop of the product shot) */}
      <div className="itg-matcha absolute inset-0" style={{ clipPath: "circle(0% at 50% 58%)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/macro/matcha-glass-marble.webp" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover will-change-transform" />
      </div>
      {/* espresso current */}
      <div className="itg-espresso absolute inset-0" style={{ clipPath: "polygon(0 0,0 0,0 0)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/macro/espresso-marble.webp" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover will-change-transform" />
      </div>
      {/* cream flood that hands over to the menu */}
      <div className="itg-cream absolute inset-0 bg-[#F3EBDD]" style={{ clipPath: "polygon(0 0,0 0,0 0)" }} />

      {/* copy */}
      <div className="pointer-events-none absolute inset-x-5 bottom-10 md:inset-x-[4vw] md:bottom-auto md:top-[16vh]">
        <p className="font-mono text-[11px] uppercase tracking-[0.35em] opacity-70 md:text-[12px]">
          {line("itg-line-a", "Scroll · Into the glass")}
        </p>
        <h2 className="relative mt-3 font-display text-[clamp(52px,10vw,176px)] leading-[0.84] tracking-[-0.05em]">
          <span className="absolute inset-x-0 top-0">
            {line("itg-line-a", "Into")}
            {line("itg-line-a", <em className="italic">the glass</em>)}
          </span>
          <span className="absolute inset-x-0 top-0 text-[#F3EBDD]">
            {line("itg-line-b opacity-0", "Green")}
            {line("itg-line-b opacity-0", <em className="italic">marble</em>)}
          </span>
          <span className="absolute inset-x-0 top-0 text-[#F3EBDD]">
            {line("itg-line-c opacity-0", "Espresso")}
            {line("itg-line-c opacity-0", <em className="italic">current</em>)}
          </span>
          <span className="invisible block">Espresso<br />current</span>
        </h2>
      </div>
    </section>
  );
}
