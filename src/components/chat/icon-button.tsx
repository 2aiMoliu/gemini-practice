"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Read by assistive technology and shown as a tooltip. Never shown as text. */
  label: string;
  children: ReactNode;
};

/** An icon-only control. A disabled control keeps its place and disappears. */
export function IconButton({ label, className = "", children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-ink transition-opacity duration-150 hover:opacity-55 disabled:pointer-events-none disabled:opacity-0 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
