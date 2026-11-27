import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  Noto_Sans_Arabic,
  Noto_Sans_Devanagari,
  Noto_Sans_JP,
  Noto_Sans_KR,
  Noto_Sans_SC,
  Newsreader,
} from "next/font/google";
import "./globals.css";

// The voice of the page: a text serif for everything that is said.
const serif = Newsreader({
  subsets: ["latin", "latin-ext", "vietnamese"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
});

// Code and raw tool data.
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-plex-mono",
});

/*
 * Scripts the serif does not cover. Used by the placeholder only. Browsers
 * download just the slice a line needs, so none is preloaded.
 * One family per language: the Japanese family has no Hangul and no
 * simplified-only characters, so Chinese and Korean need their own.
 */
const cjkJp = Noto_Sans_JP({
  weight: ["400"],
  preload: false,
  variable: "--font-noto-jp",
});

const cjkSc = Noto_Sans_SC({
  weight: ["400"],
  preload: false,
  variable: "--font-noto-sc",
});

const cjkKr = Noto_Sans_KR({
  weight: ["400"],
  preload: false,
  variable: "--font-noto-kr",
});

const arabic = Noto_Sans_Arabic({
  weight: ["400"],
  preload: false,
  variable: "--font-noto-ar",
});

const devanagari = Noto_Sans_Devanagari({
  weight: ["400"],
  preload: false,
  variable: "--font-noto-hi",
});

const fonts = [serif, mono, cjkJp, cjkSc, cjkKr, arabic, devanagari]
  .map((font) => font.variable)
  .join(" ");

export const metadata: Metadata = {
  title: "Agent Chat",
  description: "Chat with an agent that calls tools and renders UI blocks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fonts}>
      <body className="bg-paper text-ink">{children}</body>
    </html>
  );
}
