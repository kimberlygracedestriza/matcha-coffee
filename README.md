# matcha-coffee

Matcha and Coffee Shop animated website: **The Pour Club**.

Built with Next.js (App Router), TypeScript, Tailwind CSS, GSAP (ScrollTrigger, Draggable) and Lenis.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Production build:

```bash
npm run build && npm start
```

## What's on the page

- **Perfect Pour intro**: the real pour video, assets preloaded first, Skip Intro, plays once per browser session (`sessionStorage`), and hands off to the hero glass at the video's last frame.
- **Hero**: an anchored, tilted glass with layered ingredients at three depths, Matcha/Coffee tabs, eight thumbnails, arrows, drag/swipe and keyboard (←/→, 1–8).
- **Liquid Morph** on every flavor switch (WebGL shader, with a CSS clip-path fallback). Switching between Matcha and Coffee triggers a pour takeover with drips.
- **Into the Glass**: a scroll-driven dive into macro crops of the real drinks.
- **Choose Your Craving**: an editorial eight-drink menu. Picking a drink switches the hero to it.
- **Build Your Own Pour**: base, milk, flavor, ice and sweetness, with an SVG preview that is drawn directly from the selected options.
- **From Leaf to Latte / From Bean to Bliss**: pinned horizontal stories on desktop and stacked stories on mobile.
- **Hold to Pour**: hold the button (or Space/Enter) to play the real pour footage, release to pause, plus Reset.
- **Pick Your Mood**: recommendations ranked from each drink's tasting profile.
- **Grand Finale**: the eight drinks and the green and espresso ribbons meeting, then a compact footer.

Reduced-motion users get static layouts and short crossfades. Lower sections lazy-load images and video, and offscreen loops pause.

## Content to replace

The source assets contained imagery and video only. Drink names, descriptions, prices, calories and caffeine in `src/data/drinks.ts`, and the opening hours in `src/components/Footer.tsx`, are placeholders.

There is no checkout or sign-up. "Copy my order" copies a text summary of the drink to the clipboard.

## Structure

- `src/components/`: one component per section, plus `Intro`, `Hero`, `Cursor` and `Header`
- `src/lib/liquid.ts`: the liquid-front maths shared by the shader, masks and fallback
- `src/lib/liquidGL.ts`: the WebGL background renderer
- `src/data/drinks.ts`: drinks, palettes, ingredient slots
- `public/assets/`: optimized WebP cutouts, ingredient sprites, macro crops and encoded videos
