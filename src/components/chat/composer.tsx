"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";
import { IconButton } from "./icon-button";
import { Placeholder } from "./placeholder";

type Props = {
  value: string;
  running: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
};

/**
 * The writing line: one rule, the text on it, one control at its end.
 * While it is empty, a placeholder says what the line is for.
 * Enter sends. Shift+Enter makes a new line.
 */
export function Composer({ value, running, onChange, onSend, onStop }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);

  // Grow with the text. CSS caps the height (max-h-48).
  //
  // Scroll only once the text is taller than that cap. A field that fits
  // never shows a scrollbar, even when rounded metrics leave a sub-pixel
  // overflow (a root font size other than 16px makes line heights fractional).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
    const tallerThanCap = el.scrollHeight > el.clientHeight + 1;
    el.style.overflowY = tallerThanCap ? "auto" : "hidden";
  }, [value]);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSend();
    }
  }

  return (
    <div className="flex items-end gap-3 border-t border-quiet/40">
      <div className="relative flex-1">
        <textarea
          ref={ref}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          rows={1}
          aria-label="Message"
          className="relative block max-h-48 min-h-14 w-full resize-none overflow-y-hidden bg-transparent py-4 text-[1.125rem] leading-[1.5] text-ink focus:outline-none"
        />
        <Placeholder show={value === ""} paused={focused} />
      </div>
      <div className="flex h-14 items-center">
        {running ? (
          <IconButton label="Stop" onClick={onStop}>
            <Square size={12} fill="currentColor" strokeWidth={0} />
          </IconButton>
        ) : (
          <IconButton
            label="Send"
            onClick={onSend}
            disabled={value.trim() === ""}
          >
            <ArrowUp size={20} strokeWidth={1.75} />
          </IconButton>
        )}
      </div>
    </div>
  );
}
