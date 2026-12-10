"use client";

import { scrollToId } from "@/data/drinks";

const LINKS: [string, string][] = [
  ["Menu", "#craving"],
  ["Build", "#build"],
  ["Hold to pour", "#pour"],
  ["Mood", "#mood"],
];

export default function Footer() {
  return (
    <footer className="bg-[#3B2418] px-5 py-10 text-[#F3EBDD] md:px-[4vw] md:py-12">
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-[clamp(40px,6vw,88px)] leading-[0.85] tracking-[-0.05em]">
            The Pour <em className="italic text-[#C89A6E]">Club</em>
          </p>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-[#F3EBDD]/65">Matcha and coffee, built in the glass and handed over unstirred.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {LINKS.map(([l, h]) => (
            <a
              key={h}
              href={h}
              onClick={(e) => {
                e.preventDefault();
                scrollToId(h);
              }}
              className="nav-link text-[#F3EBDD]/85"
            >
              {l}
            </a>
          ))}
        </nav>
        <div className="font-mono text-[11px] uppercase leading-relaxed tracking-[0.2em] text-[#F3EBDD]/60 md:text-right">
          <p>Mon–Fri 7–19 · Sat 8–20 · Sun 8–17</p>
          <p>© {2026} The Pour Club</p>
        </div>
      </div>
    </footer>
  );
}
