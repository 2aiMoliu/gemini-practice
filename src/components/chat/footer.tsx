"use client";

import { SquarePen } from "lucide-react";
import type { ModelConfig } from "@/lib/model";
import { IconButton } from "./icon-button";

type Props = {
  model: ModelConfig | null;
  canReset: boolean;
  onReset: () => void;
};

/** One status line: who answers, and the way to start over. */
export function Footer({ model, canReset, onReset }: Props) {
  return (
    <footer className="flex items-center justify-between gap-4 pb-4 text-[0.8125rem] leading-none">
      <p className="flex min-w-0 items-baseline gap-2" data-testid="model-label">
        {model ? (
          <>
            <span className="text-quiet">{model.provider}</span>
            <span className="truncate">{model.modelId}</span>
          </>
        ) : (
          <span className="text-quiet">No API key</span>
        )}
      </p>
      <IconButton label="New chat" onClick={onReset} disabled={!canReset}>
        <SquarePen size={18} strokeWidth={1.5} />
      </IconButton>
    </footer>
  );
}
