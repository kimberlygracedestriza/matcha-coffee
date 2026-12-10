export type Category = "matcha" | "coffee";

export type Palette = {
  /** light centre glow of the background */
  bgA: string;
  /** deeper edge tone of the background */
  bgB: string;
  /** liquid colour used for the morph ribbon, cursor and accents */
  liquid: string;
  /** secondary ribbon colour (milk / crema highlight) */
  cream: string;
  /** text colour on this background */
  ink: string;
  /** muted text colour */
  muted: string;
};

export type Drink = {
  slug: string;
  category: Category;
  /** giant editorial headline word */
  word: string;
  name: string;
  tagline: string;
  description: string;
  notes: string[];
  build: string[];
  price: string;
  size: string;
  caffeine: string;
  kcal: string;
  meters: { label: string; value: number }[];
  image: string;
  thumb: string;
  /** natural pixel size of the cutout */
  w: number;
  h: number;
  /** horizontal centre of the glass body inside the cutout, 0..1 */
  bodyX: number;
  palette: Palette;
  /** sprites placed into the 13 depth slots around the glass */
  sprites: string[];
};

const I = (f: string) => `/assets/ingredients/${f}.webp`;
const range = (k: string, ids: number[]) => ids.map((n) => I(`${k}-${n}`));

// Syrup droplets grouped by colour (classified from the source sheet).
const SYRUP = {
  red: range("syrup", [1, 6, 11, 17]),
  orange: range("syrup", [2, 4, 7, 12, 16]),
  dark: range("syrup", [3, 9, 10, 13]),
  green: range("syrup", [5, 8, 14, 20, 21, 24]),
  amber: range("syrup", [15, 18, 19, 22, 23]),
};
const S = {
  leaf: range("tea-leaf", [1, 2, 3, 4, 5, 6, 7, 8]),
  powder: range("matcha-powder", [1, 2, 3, 4, 5, 6]),
  ice: range("ice", [4, 5, 6, 7, 1, 2]),
  milk: range("milk-splash", [1, 2, 3, 4, 5, 6]),
  strawberry: range("strawberry", [1, 4, 2, 5, 3, 6, 7, 8]),
  mango: range("mango", [2, 3, 4, 5, 6, 7, 1]),
  coconut: range("coconut", [1, 2, 3, 4, 5, 6, 7, 8]),
  bean: range("coffee-bean", [1, 2, 3, 4, 5, 6, 7, 8]),
  caramel: range("caramel", [4, 5, 6, 7, 1, 2, 3]),
  chocolate: range("chocolate", [1, 2, 3, 4, 5, 6, 7, 8]),
};

/**
 * Fill the 13 slots (6 background, 4 midground, 3 foreground) by
 * dealing sprites from each group in turn, so every drink shows a
 * balanced mix of its own ingredients.
 */
function deal(groups: string[][], count = 13): string[] {
  const out: string[] = [];
  const cursors = groups.map(() => 0);
  let g = 0;
  while (out.length < count) {
    const list = groups[g % groups.length];
    out.push(list[cursors[g % groups.length]++ % list.length]);
    g++;
  }
  return out;
}

const D = (slug: string) => ({
  image: `/assets/drinks/${slug}.webp`,
  thumb: `/assets/thumbs/${slug}.webp`,
});

export const DRINKS: Drink[] = [
  {
    slug: "ceremonial-matcha",
    category: "matcha",
    word: "Matcha",
    name: "Ceremonial Matcha",
    tagline: "The house pour",
    description:
      "Stone-ground ceremonial matcha whisked to a bright froth and poured over cold milk and ice, marbling as it falls.",
    notes: ["Grassy", "Umami", "Velvet"],
    build: ["Ice", "Cold milk", "Whisked ceremonial matcha"],
    price: "$6.50",
    size: "16 oz",
    caffeine: "70 mg",
    kcal: "140",
    meters: [
      { label: "Sweetness", value: 1 },
      { label: "Body", value: 3 },
      { label: "Intensity", value: 4 },
    ],
    w: 706, h: 1500, bodyX: 0.445,
    palette: { bgA: "#EEF1DF", bgB: "#B7C98F", liquid: "#6E9A3C", cream: "#F6F1E4", ink: "#1F3B2C", muted: "#4E6650" },
    sprites: deal([S.leaf, S.ice, S.powder, S.milk, SYRUP.green]),
    ...D("ceremonial-matcha"),
  },
  {
    slug: "strawberry-matcha",
    category: "matcha",
    word: "Strawberry",
    name: "Strawberry Matcha",
    tagline: "Berry, cream, green",
    description:
      "Crushed strawberry purée at the base, cold milk through the middle and a ribbon of ceremonial matcha poured over the top.",
    notes: ["Jammy", "Bright", "Creamy"],
    build: ["Strawberry purée", "Ice & cold milk", "Ceremonial matcha"],
    price: "$7.25",
    size: "16 oz",
    caffeine: "70 mg",
    kcal: "210",
    meters: [
      { label: "Sweetness", value: 3 },
      { label: "Body", value: 3 },
      { label: "Intensity", value: 3 },
    ],
    w: 759, h: 1500, bodyX: 0.429,
    palette: { bgA: "#F7E8E1", bgB: "#E7A69C", liquid: "#C8323A", cream: "#F8EDE6", ink: "#3A1A18", muted: "#7A4A44" },
    sprites: deal([S.strawberry, S.leaf, S.ice, SYRUP.red, S.milk, S.powder]),
    ...D("strawberry-matcha"),
  },
  {
    slug: "mango-matcha",
    category: "matcha",
    word: "Mango",
    name: "Mango Matcha",
    tagline: "Sun-ripe and grassy",
    description:
      "Alphonso mango folded into the bottom of the glass, then milk and ceremonial matcha poured through so the layers swirl gold and green.",
    notes: ["Tropical", "Silky", "Fresh"],
    build: ["Mango purée", "Ice & cold milk", "Ceremonial matcha"],
    price: "$7.25",
    size: "16 oz",
    caffeine: "70 mg",
    kcal: "220",
    meters: [
      { label: "Sweetness", value: 3 },
      { label: "Body", value: 3 },
      { label: "Intensity", value: 3 },
    ],
    w: 769, h: 1500, bodyX: 0.409,
    palette: { bgA: "#FAF0D6", bgB: "#EDBE5E", liquid: "#E39A16", cream: "#FBF3E0", ink: "#2F2A12", muted: "#6B5A2C" },
    sprites: deal([S.mango, S.leaf, S.ice, SYRUP.orange, S.powder]),
    ...D("mango-matcha"),
  },
  {
    slug: "coconut-cloud-matcha",
    category: "matcha",
    word: "Coconut",
    name: "Coconut Cloud Matcha",
    tagline: "Soft as a cloud",
    description:
      "Toasted coconut milk and a cloud of cold foam, finished with a slow pour of matcha that drifts through the glass in pale green streaks.",
    notes: ["Nutty", "Airy", "Mellow"],
    build: ["Ice", "Coconut milk & cloud foam", "Ceremonial matcha"],
    price: "$7.00",
    size: "16 oz",
    caffeine: "70 mg",
    kcal: "180",
    meters: [
      { label: "Sweetness", value: 2 },
      { label: "Body", value: 2 },
      { label: "Intensity", value: 2 },
    ],
    w: 705, h: 1500, bodyX: 0.405,
    palette: { bgA: "#F6F4EA", bgB: "#CFD9B7", liquid: "#93AE63", cream: "#FFFDF5", ink: "#1F3B2C", muted: "#56684F" },
    sprites: deal([S.coconut, S.milk, S.leaf, S.ice, SYRUP.green]),
    ...D("coconut-cloud-matcha"),
  },
  {
    slug: "classic-iced-latte",
    category: "coffee",
    word: "Espresso",
    name: "Classic Iced Latte",
    tagline: "Double shot, cold milk",
    description:
      "A double ristretto of our house espresso poured over ice and cold milk, left unstirred so it bleeds down the glass in amber ribbons.",
    notes: ["Cocoa", "Toasted", "Round"],
    build: ["Ice", "Cold milk", "Double ristretto"],
    price: "$5.75",
    size: "16 oz",
    caffeine: "130 mg",
    kcal: "150",
    meters: [
      { label: "Sweetness", value: 1 },
      { label: "Body", value: 4 },
      { label: "Intensity", value: 4 },
    ],
    w: 682, h: 1500, bodyX: 0.427,
    palette: { bgA: "#F1E6D6", bgB: "#C29C78", liquid: "#6E3F22", cream: "#F2DFC4", ink: "#3B2418", muted: "#6E5141" },
    sprites: deal([S.bean, S.ice, S.milk, SYRUP.dark]),
    ...D("classic-iced-latte"),
  },
  {
    slug: "salted-caramel-latte",
    category: "coffee",
    word: "Caramel",
    name: "Salted Caramel Latte",
    tagline: "Burnt sugar, sea salt",
    description:
      "House-cooked salted caramel stirred into espresso and poured over cold milk, so every sip moves between bittersweet and buttery.",
    notes: ["Buttery", "Salted", "Toffee"],
    build: ["Salted caramel", "Ice & cold milk", "Double espresso"],
    price: "$6.75",
    size: "16 oz",
    caffeine: "130 mg",
    kcal: "240",
    meters: [
      { label: "Sweetness", value: 4 },
      { label: "Body", value: 4 },
      { label: "Intensity", value: 3 },
    ],
    w: 740, h: 1500, bodyX: 0.394,
    palette: { bgA: "#F6E5CC", bgB: "#D69550", liquid: "#B0661F", cream: "#F7E6CC", ink: "#3B2418", muted: "#734F33" },
    sprites: deal([S.caramel, S.bean, S.ice, SYRUP.amber, S.milk]),
    ...D("salted-caramel-latte"),
  },
  {
    slug: "vanilla-sweet-cream",
    category: "coffee",
    word: "Vanilla",
    name: "Vanilla Sweet Cream",
    tagline: "Slow and silky",
    description:
      "Vanilla bean sweet cream folded with cold milk under a single slow shot of espresso: the softest coffee on the bar.",
    notes: ["Vanilla", "Creamy", "Gentle"],
    build: ["Ice", "Vanilla sweet cream", "Single espresso"],
    price: "$6.25",
    size: "16 oz",
    caffeine: "75 mg",
    kcal: "190",
    meters: [
      { label: "Sweetness", value: 3 },
      { label: "Body", value: 3 },
      { label: "Intensity", value: 2 },
    ],
    w: 658, h: 1500, bodyX: 0.422,
    palette: { bgA: "#FAF4EA", bgB: "#E0CDB0", liquid: "#B88F5E", cream: "#FFFAF0", ink: "#3B2418", muted: "#7A6250" },
    sprites: deal([S.milk, S.bean, S.ice, SYRUP.amber]),
    ...D("vanilla-sweet-cream"),
  },
  {
    slug: "iced-mocha",
    category: "coffee",
    word: "Mocha",
    name: "Iced Mocha",
    tagline: "Dark chocolate, deep roast",
    description:
      "70% dark chocolate melted into a double shot and poured over ice and milk, heavy, glossy and unapologetically rich.",
    notes: ["Cacao", "Dense", "Bittersweet"],
    build: ["Dark chocolate", "Ice & cold milk", "Double espresso"],
    price: "$6.75",
    size: "16 oz",
    caffeine: "140 mg",
    kcal: "260",
    meters: [
      { label: "Sweetness", value: 3 },
      { label: "Body", value: 5 },
      { label: "Intensity", value: 5 },
    ],
    w: 741, h: 1500, bodyX: 0.411,
    palette: { bgA: "#B99781", bgB: "#3F2519", liquid: "#2B160D", cream: "#C89A6E", ink: "#F3EBDD", muted: "#D9C2AC" },
    sprites: deal([S.chocolate, S.bean, S.ice, SYRUP.dark, S.milk]),
    ...D("iced-mocha"),
  },
];

/** Depth slots around the anchored glass: x/y in % of stage, size in vmin. */
export type Slot = { x: number; y: number; size: number; depth: "bg" | "mg" | "fg"; rot: number };
export const SLOTS: Slot[] = [
  { x: 20, y: 24, size: 7, depth: "bg", rot: -18 },
  { x: 80, y: 20, size: 6.5, depth: "bg", rot: 22 },
  { x: 13, y: 58, size: 6, depth: "bg", rot: 35 },
  { x: 87, y: 54, size: 7, depth: "bg", rot: -28 },
  { x: 63, y: 13, size: 5, depth: "bg", rot: 12 },
  { x: 38, y: 13, size: 5.5, depth: "bg", rot: -40 },
  { x: 31, y: 38, size: 11, depth: "mg", rot: -12 },
  { x: 70, y: 34, size: 12, depth: "mg", rot: 18 },
  { x: 33, y: 70, size: 10, depth: "mg", rot: 24 },
  { x: 69, y: 70, size: 11.5, depth: "mg", rot: -16 },
  { x: 8, y: 86, size: 21, depth: "fg", rot: 14 },
  { x: 93, y: 82, size: 18, depth: "fg", rot: -22 },
  { x: 91, y: 26, size: 13, depth: "fg", rot: 30 },
];

/** Where the drink cutout's glass body sits in the Perfect Pour video's last frame (fractions of the 1920x1080 frame). */
export const VIDEO_GLASS = { cx: 950 / 1920, cy: 560 / 1080, h: 0.8, tilt: 24 };
/** Background tone of the video's final frame. */
export const VIDEO_BG = "#DDD0B9";

/** smaller cutout for cards and mobile */
export const mdImage = (d: Drink) => d.image.replace(".webp", "-md.webp");

export const MQ = {
  desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
  mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
} as const;

export const selectDrink = (i: number) => window.dispatchEvent(new CustomEvent("tpc:select", { detail: i }));
export const scrollToId = (id: string) => window.dispatchEvent(new CustomEvent("tpc:scrollto", { detail: id }));
