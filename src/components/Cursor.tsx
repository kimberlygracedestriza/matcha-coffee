"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/** A small liquid droplet that trails the pointer, stretching with speed. */
export default function Cursor() {
  const dropRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLDivElement>(null);
  const rotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const drop = dropRef.current!;
    const shape = shapeRef.current!;
    const rot = rotRef.current!;
    document.documentElement.classList.add("has-droplet");
    const xTo = gsap.quickTo(drop, "x", { duration: 0.35, ease: "power3.out" });
    const yTo = gsap.quickTo(drop, "y", { duration: 0.35, ease: "power3.out" });
    let lx = 0, ly = 0, vx = 0, vy = 0;
    let state = "";

    const onMove = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      vx = e.clientX - lx;
      vy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      gsap.set(drop, { opacity: 1 });
      const t = e.target as HTMLElement;
      const next = t.closest("button, a, [role=tab]") ? "hover" : t.closest(".hero") ? "drag" : "";
      if (next !== state) {
        state = next;
        drop.dataset.state = state;
        gsap.to(shape, { "--hover": state === "hover" ? 2.6 : state === "drag" ? 1.3 : 1, duration: 0.4, ease: "power3.out" });
        gsap.to(labelRef.current, { opacity: state === "drag" ? 1 : 0, duration: 0.25 });
      }
    };
    const tick = () => {
      // stretch along the direction of travel; the tail trails behind
      const speed = Math.min(Math.hypot(vx, vy), 60);
      const angle = Math.atan2(vy, vx) * (180 / Math.PI);
      // the teardrop's tail points up locally; turn it to trail behind the motion
      if (speed > 0.5) gsap.set(rot, { rotation: angle - 90 });
      gsap.set(shape, { "--stretch": 1 + speed / 70 });
      vx *= 0.82;
      vy *= 0.82;
    };
    const onLeave = () => gsap.to(drop, { opacity: 0, duration: 0.3 });
    const onDown = () => gsap.to(shape, { "--squash": 0.75, duration: 0.15 });
    const onUp = () => gsap.to(shape, { "--squash": 1, duration: 0.5, ease: "elastic.out(1,0.4)" });
    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    gsap.ticker.add(tick);
    return () => {
      document.documentElement.classList.remove("has-droplet");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div ref={dropRef} className="droplet pointer-events-none fixed left-0 top-0 z-[90] opacity-0" aria-hidden>
      <div ref={rotRef} className="droplet-rot">
        <div ref={shapeRef} className="droplet-shape" />
      </div>
      <span ref={labelRef} className="droplet-label">Drag</span>
    </div>
  );
}
