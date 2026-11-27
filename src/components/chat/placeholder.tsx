"use client";

import { useEffect, useRef, useState } from "react";

/** One line, in the visitor's language first, then one language after another. */
type Line = { lang: string; text: string };

/*
 * "Ask anything". Each line is the natural phrase for that language, not a
 * word-for-word translation. Scripts the page's serif does not cover are set
 * in a matching Noto Sans (see globals.css), so no line shows empty boxes.
 */
const LINES: Line[] = [
  { lang: "en", text: "Ask anything" },
  { lang: "ja", text: "何でも聞いてください" },
  { lang: "zh-Hans", text: "什么都可以问" },
  { lang: "ko", text: "무엇이든 물어보세요" },
  { lang: "es", text: "Pregunta lo que quieras" },
  { lang: "pt", text: "Pergunte o que quiser" },
  { lang: "fr", text: "Posez votre question" },
  { lang: "de", text: "Frag mich alles" },
  { lang: "id", text: "Tanya apa saja" },
  { lang: "vi", text: "Hỏi gì cũng được" },
  { lang: "ar", text: "اسألني أي شيء" },
  { lang: "hi", text: "कुछ भी पूछें" },
];

const HOLD_MS = 2600; // a line stays long enough to be read
const FADE_MS = 360; // out, then in
const GAP_MS = 120; // blank between two lines, so they never overlap

/** The first line that matches a language the visitor prefers. Runs in the browser only. */
function firstIndex(): number {
  const preferred = (navigator.languages ?? [navigator.language]).flatMap((tag) => {
    const parts = tag.toLowerCase().split("-");
    return [parts[0], parts.join("-")];
  });
  for (const wanted of preferred) {
    const index = LINES.findIndex(
      (line) => line.lang === wanted || line.lang.startsWith(`${wanted}-`),
    );
    if (index >= 0) return index;
  }
  return 0;
}

/**
 * The placeholder of the writing line. It says what the line is for, in the
 * visitor's own language first. It is drawn for the eye only: the field
 * itself has its accessible name.
 */
export function Placeholder({ show, paused }: { show: boolean; paused: boolean }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    let cancelled = false;
    const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

    void (async () => {
      let current = firstIndex();
      await wait(0);
      if (cancelled) return;
      setIndex(current);

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      while (!cancelled) {
        await wait(HOLD_MS);
        // Hold the line while the visitor is in the field.
        while (pausedRef.current && !cancelled) await wait(200);
        if (cancelled) return;

        setVisible(false);
        await wait(FADE_MS + GAP_MS);
        if (cancelled) return;

        current = (current + 1) % LINES.length;
        setIndex(current);
        await wait(32); // let the new line paint while it is still invisible
        if (cancelled) return;
        setVisible(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const line = LINES[index] ?? LINES[0];

  return (
    <span
      aria-hidden
      dir="auto"
      lang={line.lang}
      className={`placeholder-text pointer-events-none absolute inset-x-0 top-0 py-4 text-left text-[1.125rem] leading-[1.5] text-quiet transition-opacity duration-[360ms] ease-out ${
        show && visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {line.text}
    </span>
  );
}
