import type { Metadata, Viewport } from "next";
import { Fraunces, Inter_Tight, DM_Mono } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  style: ["normal", "italic"],
});

const sans = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const mono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "The Pour Club — Matcha & Coffee, poured to order",
  description:
    "Eight signature pours across matcha and coffee, built in the glass and handed over unstirred.",
};

export const viewport: Viewport = {
  themeColor: "#F3EBDD",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} antialiased`}>
      <head>
        <link rel="preload" as="image" href="/assets/drinks/ceremonial-matcha.webp" fetchPriority="high" />
        <link rel="preload" as="image" href="/assets/video/pour-first.jpg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
