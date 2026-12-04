"use client";

import { SquarePen } from "lucide-react";
import type { ModelCatalog, ModelConfig } from "@/lib/model-catalog";
import { IconButton } from "./icon-button";
import { ModelLabel, ModelPicker } from "./model-picker";

type Props = {
  catalog: ModelCatalog;
  selection: ModelConfig | null;
  onSelect: (selection: ModelConfig) => void;
  /** Design review only: the picker starts open. */
  pickerOpen?: boolean;
  canReset: boolean;
  onReset: () => void;
};

/**
 * One status line: who answers, and the way to start over.
 * The status line is a picker when there is more than one Model to pick.
 */
export function Footer({ catalog, selection, onSelect, pickerOpen = false, canReset, onReset }: Props) {
  return (
    <footer className="flex items-center justify-between gap-4 pb-4 text-[0.8125rem] leading-none">
      {catalog.length > 1 ? (
        <ModelPicker catalog={catalog} selection={selection} onSelect={onSelect} defaultOpen={pickerOpen} />
      ) : (
        <p className="flex min-w-0 items-baseline gap-2" data-testid="model-label">
          <ModelLabel selection={selection} />
        </p>
      )}
      <IconButton label="New chat" onClick={onReset} disabled={!canReset}>
        <SquarePen size={18} strokeWidth={1.5} />
      </IconButton>
    </footer>
  );
}
