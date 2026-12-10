"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";

export default function Header({ onNav }: { onNav: (target: string) => void }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: "#top",
      start: "bottom 80px",
      onEnter: () => ref.current?.classList.add("is-solid"),
      onLeaveBack: () => ref.current?.classList.remove("is-solid"),
    });
    return () => st.kill();
  }, []);

  const link = (id: string, label: string) => (
    <a
      href={`#${id}`}
      onClick={(e) => {
        e.preventDefault();
        onNav(`#${id}`);
      }}
      className="nav-link"
    >
      {label}
    </a>
  );

  return (
    <header ref={ref} className="site-header fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 md:px-[4vw] md:py-6">
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onNav("#top");
        }}
        className="flex items-center gap-2.5"
        aria-label="The Pour Club, home"
      >
        <span className="logo-drop" aria-hidden />
        <span className="font-display text-[19px] leading-none tracking-[-0.02em] md:text-[22px]">
          The Pour <em className="italic">Club</em>
        </span>
      </a>
      <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
        {link("craving", "Menu")}
        {link("build", "Build")}
        {link("leaf", "Stories")}
        {link("pour", "Hold to pour")}
        {link("mood", "Mood")}
      </nav>
      <a
        href="#build"
        onClick={(e) => {
          e.preventDefault();
          onNav("#build");
        }}
        className="header-cta rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.22em] md:px-5 md:py-2.5"
      >
        Build a pour
      </a>
    </header>
  );
}
