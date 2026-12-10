"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { MQ } from "@/data/drinks";

type Chapter = { n: string; title: string; body: string; sprites: { src: string; x: number; y: number; s: number; r: number; d: number }[] };
type Story = { id: string; kicker: string; title: [string, string]; intro: string; bg: string; ink: string; accent: string; hero: string; chapters: Chapter[] };

const I = (f: string) => `/assets/ingredients/${f}.webp`;

export const LEAF: Story = {
  id: "leaf",
  kicker: "Story I",
  title: ["From leaf", "to latte"],
  intro: "Ceremonial matcha is the whole leaf, shaded, steamed and stone-ground. Here is how it reaches your glass.",
  bg: "#1F3B2C",
  ink: "#F3EBDD",
  accent: "#B7C98F",
  hero: "/assets/drinks/ceremonial-matcha-md.webp",
  chapters: [
    { n: "01", title: "Shade-grown", body: "Weeks before harvest the tea bushes are covered, pushing chlorophyll and sweetness into the youngest leaves.", sprites: [{ src: I("tea-leaf-1"), x: 62, y: 30, s: 30, r: -12, d: 1.2 }, { src: I("tea-leaf-3"), x: 82, y: 64, s: 22, r: 24, d: 0.7 }, { src: I("tea-leaf-6"), x: 52, y: 74, s: 14, r: 40, d: 0.4 }] },
    { n: "02", title: "Stone-ground", body: "Leaves are de-veined and milled slowly on granite until they are finer than flour: vivid, grassy, alive.", sprites: [{ src: I("matcha-powder-1"), x: 66, y: 38, s: 30, r: 0, d: 1 }, { src: I("matcha-powder-4"), x: 84, y: 70, s: 18, r: 20, d: 0.6 }, { src: I("tea-leaf-8"), x: 50, y: 68, s: 14, r: -30, d: 0.35 }] },
    { n: "03", title: "Whisked", body: "Two grams, a little warm water, and a bamboo whisk in quick zig-zags until the surface turns to foam.", sprites: [{ src: I("syrup-5"), x: 64, y: 34, s: 16, r: 0, d: 1.3 }, { src: I("syrup-14"), x: 82, y: 56, s: 11, r: 0, d: 0.8 }, { src: I("matcha-powder-2"), x: 56, y: 72, s: 22, r: 10, d: 0.5 }] },
    { n: "04", title: "Poured", body: "Over ice and cold milk, from height. No spoon: the green finds its own way down.", sprites: [{ src: I("milk-splash-2"), x: 70, y: 28, s: 26, r: -10, d: 1 }, { src: I("ice-5"), x: 86, y: 66, s: 16, r: 14, d: 0.7 }, { src: I("ice-6"), x: 54, y: 76, s: 12, r: -18, d: 0.4 }] },
  ],
};

export const BEAN: Story = {
  id: "bean",
  kicker: "Story II",
  title: ["From bean", "to bliss"],
  intro: "Our house espresso is roasted for sweetness and pulled short, so it can stand up to milk without bullying it.",
  bg: "#2A170E",
  ink: "#F3EBDD",
  accent: "#C89A6E",
  hero: "/assets/drinks/classic-iced-latte-md.webp",
  chapters: [
    { n: "01", title: "Picked ripe", body: "Only the deep-red cherries make it. The seed inside each one is what we call a coffee bean.", sprites: [{ src: I("coffee-bean-2"), x: 64, y: 32, s: 20, r: -18, d: 1.2 }, { src: I("coffee-bean-5"), x: 84, y: 60, s: 14, r: 30, d: 0.7 }, { src: I("coffee-bean-7"), x: 54, y: 74, s: 10, r: 60, d: 0.4 }] },
    { n: "02", title: "Slow roast", body: "A gentle medium roast that pulls out cocoa, caramel and toasted nuts instead of smoke.", sprites: [{ src: I("caramel-5"), x: 66, y: 34, s: 22, r: 8, d: 1 }, { src: I("chocolate-2"), x: 84, y: 66, s: 18, r: -20, d: 0.7 }, { src: I("coffee-bean-1"), x: 52, y: 70, s: 13, r: 15, d: 0.4 }] },
    { n: "03", title: "Pulled short", body: "A ristretto: half the water, all the syrupy body. Twenty-five seconds, then it stops.", sprites: [{ src: I("syrup-3"), x: 64, y: 34, s: 17, r: 0, d: 1.3 }, { src: I("syrup-15"), x: 82, y: 58, s: 12, r: 0, d: 0.8 }, { src: I("syrup-9"), x: 56, y: 76, s: 9, r: 0, d: 0.5 }] },
    { n: "04", title: "Poured", body: "Onto cold milk and ice so it bleeds down the glass in amber ribbons. Stir it, or don't.", sprites: [{ src: I("milk-splash-4"), x: 70, y: 30, s: 26, r: 14, d: 1 }, { src: I("ice-4"), x: 86, y: 64, s: 16, r: -10, d: 0.7 }, { src: I("coffee-bean-3"), x: 54, y: 76, s: 11, r: 40, d: 0.4 }] },
  ],
};

export default function StorySection({ story }: { story: Story }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();

    // desktop: a pinned, horizontally travelling film strip
    mm.add(MQ.desktop, () => {
      const track = q(".st-track")[0] as HTMLElement;
      const dist = () => track.scrollWidth - window.innerWidth;
      const scroller = gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      // ingredient sprites drift at their own depth inside each panel
      q(".st-sprite").forEach((el) => {
        const d = Number((el as HTMLElement).dataset.d);
        gsap.fromTo(el, { xPercent: 60 * d, rotation: `-=${20 * d}` }, {
          xPercent: -60 * d, rotation: `+=${20 * d}`, ease: "none",
          scrollTrigger: { trigger: el.closest(".st-panel"), containerAnimation: scroller, start: "left right", end: "right left", scrub: true },
        });
      });
      q(".st-panel-copy").forEach((el) => {
        gsap.from(el.children, {
          yPercent: 60, opacity: 0, stagger: 0.08, ease: "power3.out", duration: 1,
          scrollTrigger: { trigger: el, containerAnimation: scroller, start: "left 75%", toggleActions: "play none none reverse" },
        });
      });
      gsap.fromTo(q(".st-hero-img"), { yPercent: 12, rotation: 6 }, { yPercent: -6, rotation: -2, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "top top", scrub: true } });
    });

    // mobile: a vertical, art-directed stack with its own reveals
    mm.add(MQ.mobile, () => {
      q(".st-panel").forEach((panel) => {
        gsap.from(panel.querySelectorAll(".st-panel-copy > *"), { y: 40, opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: panel, start: "top 80%" } });
        panel.querySelectorAll<HTMLElement>(".st-sprite").forEach((sp) => {
          const d = Number(sp.dataset.d);
          gsap.fromTo(sp, { yPercent: 40 * d }, { yPercent: -40 * d, ease: "none", scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true } });
        });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} id={story.id} className="relative overflow-hidden" style={{ background: story.bg, color: story.ink }} aria-label={story.title.join(" ")}>
      <div className="st-track flex flex-col md:h-[100svh] md:w-max md:flex-row md:will-change-transform">
        {/* title panel */}
        <div className="st-panel relative flex min-h-[90svh] flex-col justify-end px-5 pb-14 pt-28 md:h-full md:w-[100vw] md:justify-center md:px-[4vw] md:pb-0 md:pt-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.hero} alt="" loading="lazy" decoding="async" className="st-hero-img pointer-events-none absolute right-[-12vw] top-[8svh] h-[58svh] w-auto opacity-95 drop-shadow-[0_40px_50px_rgba(0,0,0,0.4)] md:right-[8vw] md:top-[10svh] md:h-[80svh]" />
          <div className="st-panel-copy relative max-w-[min(680px,92vw)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.35em]" style={{ color: story.accent }}>{story.kicker}</p>
            <h2 className="mt-4 font-display text-[clamp(60px,10vw,180px)] leading-[0.82] tracking-[-0.05em]">
              {story.title[0]}<br /><em className="italic" style={{ color: story.accent }}>{story.title[1]}</em>
            </h2>
            <p className="mt-6 max-w-md text-[16px] leading-relaxed opacity-80">{story.intro}</p>
            <p className="mt-8 hidden font-mono text-[11px] uppercase tracking-[0.3em] opacity-60 md:block">Keep scrolling →</p>
          </div>
        </div>

        {story.chapters.map((c) => (
          <article key={c.n} className="st-panel relative flex min-h-[80svh] items-end overflow-hidden border-t px-5 pb-12 pt-16 md:h-full md:w-[72vw] md:items-center md:border-l md:border-t-0 md:px-[5vw] md:pb-0 md:pt-0" style={{ borderColor: `${story.ink}22` }}>
            <span className="pointer-events-none absolute left-3 top-6 font-display text-[44vw] italic leading-none opacity-[0.07] md:left-[3vw] md:top-[6vh] md:text-[28vw]" aria-hidden>{c.n}</span>
            {c.sprites.map((sp, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={k}
                src={sp.src}
                alt=""
                loading="lazy"
                decoding="async"
                data-d={sp.d}
                className="st-sprite pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 will-change-transform"
                style={{ left: `${sp.x}%`, top: `${sp.y * 0.8}%`, width: `${sp.s * 1.6}vmin`, transform: `rotate(${sp.r}deg)`, filter: sp.d > 1.1 ? "drop-shadow(0 30px 30px rgba(0,0,0,.45))" : sp.d < 0.5 ? "blur(2px)" : "drop-shadow(0 16px 18px rgba(0,0,0,.4))" }}
              />
            ))}
            <div className="st-panel-copy relative max-w-[min(420px,88vw)]">
              <p className="font-mono text-[12px] tracking-[0.3em]" style={{ color: story.accent }}>{c.n} / 04</p>
              <h3 className="mt-3 font-display text-[clamp(42px,5vw,84px)] italic leading-[0.95] tracking-[-0.03em]">{c.title}</h3>
              <p className="mt-4 text-[16px] leading-relaxed opacity-80">{c.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
