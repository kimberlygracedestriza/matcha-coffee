"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { DRINKS } from "@/data/drinks";

const SESSION_KEY = "tpc:perfect-pour:v1";

type Props = {
  /** called when the hero should take over; resolves when the handoff animation is done */
  onHandoff: (opts: { fromVideo: boolean; overlay: HTMLElement | null }) => Promise<void>;
};

function preloadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => (img.decode ? img.decode().catch(() => {}).finally(() => resolve()) : resolve());
    img.onerror = () => resolve();
    img.src = src;
  });
}

async function fetchWithProgress(url: string, onProgress: (f: number) => void): Promise<string> {
  const res = await fetch(url);
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body || !total) {
    const blob = await res.blob();
    onProgress(1);
    return URL.createObjectURL(blob);
  }
  const reader = res.body.getReader();
  const chunks: BlobPart[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value as BlobPart);
    loaded += value.length;
    onProgress(loaded / total);
  }
  return URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
}

export default function Intro({ onHandoff }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "playing" | "done">("loading");
  const [src, setSrc] = useState<string | null>(null);
  const handedOff = useRef(false);

  const handoff = (fromVideo: boolean) => {
    if (handedOff.current) return;
    handedOff.current = true;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {}
    gsap.to(chromeRef.current, { opacity: 0, duration: 0.35 });
    gsap.to(loaderRef.current, { opacity: 0, duration: 0.3 });
    onHandoff({ fromVideo, overlay: rootRef.current }).then(() => setPhase("done"));
  };

  useEffect(() => {
    let played = false;
    try {
      played = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {}
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const essentials = [DRINKS[0].image, ...DRINKS[0].sprites, ...DRINKS.map((d) => d.thumb)];
    const rest = [...DRINKS.slice(1).map((d) => d.image), ...DRINKS.slice(1).flatMap((d) => d.sprites)];

    let cancelled = false;
    let blobUrl: string | null = null;

    const run = async () => {
      if (played || reduced) {
        // already poured this session: preload the hero essentials and hand straight over
        await Promise.all([...essentials.map(preloadImage), document.fonts?.ready]);
        if (cancelled) return;
        handoff(false);
        rest.forEach(preloadImage);
        return;
      }
      const small = window.innerWidth < 900;
      const videoUrl = small ? "/assets/video/perfect-pour-960.mp4" : "/assets/video/perfect-pour.mp4";
      let vf = 0;
      let done = 0;
      const update = () => !cancelled && setProgress(Math.round((vf * 0.6 + (done / essentials.length) * 0.4) * 100));
      const imgs = Promise.all(
        essentials.map((s) =>
          preloadImage(s).then(() => {
            done++;
            update();
          }),
        ),
      );
      try {
        const [url] = await Promise.all([
          fetchWithProgress(videoUrl, (f) => {
            vf = f;
            update();
          }),
          imgs,
          document.fonts?.ready,
        ]);
        blobUrl = url;
        if (cancelled) return;
        setProgress(100);
        setSrc(url);
        rest.forEach(preloadImage);
      } catch {
        if (!cancelled) handoff(false);
      }
    };
    run();
    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // start playback once the video is ready
  useEffect(() => {
    const v = videoRef.current;
    if (!src || !v) return;
    const onReady = () => {
      gsap.to(loaderRef.current, { opacity: 0, duration: 0.5, ease: "power2.out" });
      gsap.fromTo(v, { opacity: 0 }, { opacity: 1, duration: 0.6 });
      gsap.fromTo(chromeRef.current, { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.3 });
      setPhase("playing");
      v.play().catch(() => handoff(false));
    };
    const onTime = () => {
      // hand over on the settled final frame
      if (v.duration && v.currentTime >= v.duration - 0.12) {
        v.pause();
        handoff(true);
      }
      const bar = rootRef.current?.querySelector<HTMLElement>(".intro-progress");
      if (bar && v.duration) bar.style.transform = `scaleX(${v.currentTime / v.duration})`;
    };
    const onEnded = () => handoff(true);
    v.addEventListener("canplaythrough", onReady, { once: true });
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("ended", onEnded);
    v.src = src;
    v.load();
    return () => {
      v.removeEventListener("canplaythrough", onReady);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // the end check above runs on timeupdate (~4x/s); poll per frame for a tighter handoff
  useEffect(() => {
    if (phase !== "playing") return;
    const v = videoRef.current;
    let raf = 0;
    const loop = () => {
      if (v && v.duration && v.currentTime >= v.duration - 0.08) {
        v.pause();
        handoff(true);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div ref={rootRef} className="intro fixed inset-0 z-[80] overflow-hidden bg-[#DDD0B9]" aria-label="The Perfect Pour intro">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover opacity-0"
        muted
        playsInline
        preload="auto"
        poster="/assets/video/pour-first.jpg"
        aria-hidden
      />

      {/* loader */}
      <div ref={loaderRef} className="absolute inset-0 grid place-items-center bg-[#EFE7D8] text-[#1F3B2C]">
        <div className="flex flex-col items-center">
          <span className="font-mono text-[11px] uppercase tracking-[0.4em] opacity-70">Now brewing</span>
          <span className="mt-4 font-display text-[clamp(44px,8vw,120px)] leading-none tracking-[-0.04em]">
            The Pour Club
          </span>
          <div className="mt-8 h-px w-[min(320px,60vw)] overflow-hidden bg-[#1F3B2C]/15">
            <div className="h-full origin-left bg-[#1F3B2C] transition-transform duration-300" style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <span className="mt-3 font-mono text-[11px] tabular-nums tracking-[0.3em]">{String(progress).padStart(3, "0")}%</span>
        </div>
      </div>

      {/* chrome over the video */}
      <div ref={chromeRef} className="pointer-events-none absolute inset-0 text-[#1F3B2C] opacity-0">
        <div className="absolute left-5 top-5 font-mono text-[11px] uppercase tracking-[0.35em] md:left-10 md:top-8">The Pour Club</div>
        <div className="absolute bottom-6 left-5 md:bottom-10 md:left-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] opacity-70">Act I</p>
          <p className="mt-2 font-display text-[clamp(34px,5vw,72px)] italic leading-none tracking-[-0.03em]">The Perfect Pour</p>
          <div className="mt-4 h-px w-[min(260px,50vw)] bg-[#1F3B2C]/20">
            <div className="intro-progress h-full origin-left scale-x-0 bg-[#1F3B2C]" />
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          videoRef.current?.pause();
          handoff(false);
        }}
        className="skip-btn absolute bottom-6 right-5 z-10 rounded-full border border-[#1F3B2C]/30 bg-[#F3EBDD]/60 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.3em] text-[#1F3B2C] backdrop-blur-md transition-colors hover:bg-[#1F3B2C] hover:text-[#F3EBDD] md:bottom-10 md:right-10"
      >
        Skip intro
      </button>
    </div>
  );
}
