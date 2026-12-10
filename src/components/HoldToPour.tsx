"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";

const STEPS = [
  { at: 0, title: "The drop", body: "One bead of matcha meets still milk." },
  { at: 0.18, title: "Clear ice", body: "Slow-frozen cubes keep the layers sharp." },
  { at: 0.36, title: "Milk first", body: "Cold milk goes in so the colour has somewhere to fall." },
  { at: 0.55, title: "From height", body: "Matcha poured from above, never stirred." },
  { at: 0.97, title: "Perfect pour", body: "Let go and admire it. Reset to pour again." },
];

/**
 * Hold to Pour: holding plays the real pour footage forward, releasing
 * pauses it exactly where it is. Works with pointer, touch and keyboard.
 */
export default function HoldToPour() {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const [pouring, setPouring] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const holding = useRef(false);

  const start = useCallback(() => {
    const v = videoRef.current;
    if (!v || holding.current) return;
    if (v.ended || (v.duration && v.currentTime >= v.duration - 0.05)) return;
    holding.current = true;
    setPouring(true);
    v.play().catch(() => {
      holding.current = false;
      setPouring(false);
    });
  }, []);

  const stop = useCallback(() => {
    holding.current = false;
    setPouring(false);
    videoRef.current?.pause();
  }, []);

  const reset = useCallback(() => {
    stop();
    const v = videoRef.current;
    if (v) v.currentTime = 0;
    setProgress(0);
  }, [stop]);

  useEffect(() => {
    const v = videoRef.current!;
    // fetch the footage only as the section approaches
    const loader = ScrollTrigger.create({
      trigger: ref.current,
      start: "top 180%",
      once: true,
      onEnter: () => {
        v.src = "/assets/video/perfect-pour-scrub.mp4";
        v.load();
      },
    });
    // never keep pouring while the section is off screen
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) stop();
    });
    io.observe(ref.current!);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!v.duration) return;
      const p = v.currentTime / v.duration;
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(289 * (1 - p));
      setProgress((old) => (Math.abs(old - p) > 0.004 ? p : old));
    };
    raf = requestAnimationFrame(loop);
    const onEnded = () => stop();
    const onReady = () => setReady(true);
    v.addEventListener("ended", onEnded);
    v.addEventListener("loadeddata", onReady);
    return () => {
      loader.kill();
      io.disconnect();
      cancelAnimationFrame(raf);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("loadeddata", onReady);
    };
  }, [stop]);

  const step = [...STEPS].reverse().find((s) => progress >= s.at) ?? STEPS[0];
  const done = progress >= 0.97;

  return (
    <section ref={ref} id="pour" className="relative overflow-hidden bg-[#DDD0B9] text-[#1F3B2C]" aria-label="Hold to pour">
      <div className="grid min-h-[100svh] md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* real footage */}
        <div className="relative h-[58svh] overflow-hidden md:h-auto">
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            muted
            playsInline
            preload="none"
            poster="/assets/video/pour-first.jpg"
            aria-label="Footage of matcha being poured over milk and ice"
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#DDD0B9] to-transparent md:hidden" aria-hidden />
          <div className="absolute left-5 top-20 rounded-full bg-[#F3EBDD]/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.25em] backdrop-blur md:left-8 md:top-28">
            {pouring ? "Pouring" : done ? "Poured" : progress > 0 ? "Paused" : "Ready"} · {Math.round(progress * 100)}%
          </div>
        </div>

        {/* control */}
        <div className="flex flex-col justify-center px-5 pb-16 pt-4 md:px-[4vw] md:py-28">
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] opacity-70">Hold to pour</p>
          <h2 className="mt-3 font-display text-[clamp(46px,6vw,100px)] leading-[0.86] tracking-[-0.045em]">
            You pour,<br /><em className="italic">we wait.</em>
          </h2>
          <div className="mt-6 min-h-[84px]" aria-live="polite">
            <p className="font-display text-[26px] italic leading-tight">{step.title}</p>
            <p className="mt-1 max-w-sm text-[15px] opacity-75">{step.body}</p>
          </div>

          <div className="mt-6 flex items-center gap-6">
            <button
              className={`htp-btn relative grid h-[112px] w-[112px] shrink-0 place-items-center rounded-full ${pouring ? "is-pouring" : ""}`}
              aria-pressed={pouring}
              aria-label={done ? "Pour complete" : "Hold to pour. Press and hold, or hold Space or Enter."}
              disabled={!ready || done}
              onPointerDown={(e) => {
                e.preventDefault();
                (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
                start();
              }}
              onPointerUp={stop}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                  e.preventDefault();
                  start();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  stop();
                }
              }}
              onBlur={stop}
            >
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r="46" fill="none" stroke="#1F3B2C" strokeOpacity="0.15" strokeWidth="3" />
                <circle ref={ringRef} cx="50" cy="50" r="46" fill="none" stroke="#6E9A3C" strokeWidth="4" strokeLinecap="round" strokeDasharray="289" strokeDashoffset="289" />
              </svg>
              <span className="htp-core grid h-[84px] w-[84px] place-items-center rounded-full bg-[#1F3B2C] text-center font-mono text-[10px] uppercase leading-tight tracking-[0.2em] text-[#F3EBDD]">
                {!ready ? "Loading" : done ? "Done" : pouring ? "Pouring" : "Hold"}
              </span>
            </button>
            <div className="text-[13px] leading-relaxed opacity-75">
              <p>Press and hold to pour. Let go to pause.</p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] opacity-80">Keyboard: hold Space or Enter</p>
              <button onClick={reset} className="mt-3 rounded-full border border-[#1F3B2C]/30 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.22em] transition-colors hover:bg-[#1F3B2C] hover:text-[#F3EBDD]">
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
