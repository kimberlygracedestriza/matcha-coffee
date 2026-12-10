"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import Hero, { type HeroAPI } from "./Hero";
import Intro from "./Intro";
import Cursor from "./Cursor";
import Header from "./Header";
import IntoTheGlass from "./IntoTheGlass";
import CravingMenu from "./CravingMenu";
import BuildYourPour from "./BuildYourPour";
import StorySection, { BEAN, LEAF } from "./StorySection";
import HoldToPour from "./HoldToPour";
import PickYourMood from "./PickYourMood";
import GrandFinale from "./GrandFinale";
import Footer from "./Footer";

export default function Experience() {
  const heroApi = useRef<HeroAPI | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [heroReady] = useState(() => {
    let resolve: (api: HeroAPI) => void = () => {};
    const promise = new Promise<HeroAPI>((r) => (resolve = r));
    return { promise, resolve };
  });

  const onHeroReady = useCallback(
    (api: HeroAPI) => {
      heroApi.current = api;
      heroReady.resolve(api);
    },
    [heroReady],
  );

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), autoRaf: false });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    window.scrollTo(0, 0);

    const onSelect = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      const far = window.scrollY > window.innerHeight * 0.5;
      if (far) lenis.scrollTo(0, { duration: 1.2, onComplete: () => heroApi.current?.goTo(i) });
      else heroApi.current?.goTo(i);
    };
    const onScrollTo = (e: Event) => lenis.scrollTo((e as CustomEvent<string>).detail, { duration: 1.4 });
    window.addEventListener("tpc:select", onSelect);
    window.addEventListener("tpc:scrollto", onScrollTo);
    return () => {
      window.removeEventListener("tpc:select", onSelect);
      window.removeEventListener("tpc:scrollto", onScrollTo);
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  const onHandoff = useCallback(async (opts: { fromVideo: boolean; overlay: HTMLElement | null }) => {
    const api = await heroReady.promise;
    await api.entrance(opts);
    lenisRef.current?.start();
    ScrollTrigger.refresh();
  }, [heroReady]);

  return (
    <>
      <Intro onHandoff={onHandoff} />
      <Cursor />
      <Header onNav={(id) => lenisRef.current?.scrollTo(id, { duration: 1.4, offset: 0 })} />
      <main>
        <Hero onReady={onHeroReady} />
        <IntoTheGlass />
        <CravingMenu />
        <BuildYourPour />
        <StorySection story={LEAF} />
        <StorySection story={BEAN} />
        <HoldToPour />
        <PickYourMood />
        <GrandFinale />
      </main>
      <Footer />
    </>
  );
}
