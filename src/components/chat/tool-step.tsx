"use client";

import type { InferUITools, ToolUIPart } from "ai";
import type { ChatTools } from "@/lib/chat-types";

type ToolPart = ToolUIPart<InferUITools<ChatTools>>;

type Summary = { text: string; mono: boolean; failed: boolean };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasEntries(value: unknown): boolean {
  return isRecord(value) && Object.keys(value).length > 0;
}

/** The result in its shortest readable form. Raw JSON only when there is none. */
function summarize(output: unknown): Summary {
  if (isRecord(output)) {
    if (output.ok === false && typeof output.error === "string") {
      return { text: output.error, mono: false, failed: true };
    }
    if (typeof output.readable === "string") {
      const zone = typeof output.timeZone === "string" ? ` (${output.timeZone})` : "";
      return { text: output.readable + zone, mono: false, failed: false };
    }
  }
  return {
    text: JSON.stringify(output, null, 2) ?? "undefined",
    mono: true,
    failed: false,
  };
}

/**
 * One tool call on the Run's trace: a node and the tool's name.
 * The node's fill is its state. Nothing else is written until it is opened.
 */
export function ToolStep({ part }: { part: ToolPart }) {
  const state =
    part.state === "output-error"
      ? "failed"
      : part.state === "output-available"
        ? "done"
        : "running";

  return (
    <details className="group relative my-4">
      <summary className="-mx-2 flex w-fit cursor-pointer list-none items-center rounded-[4px] px-2 py-1 text-[0.9375rem] leading-none text-quiet transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
        <span className="trace-node" data-state={state} aria-hidden />
        <span>{part.type.slice("tool-".length).replace(/_/g, " ")}</span>
      </summary>

      <div className="mt-2 space-y-1.5 text-[0.9375rem] leading-[1.5]">
        {hasEntries(part.input) && (
          <pre className="font-mono text-[0.8125rem] leading-[1.6] text-quiet">
            {JSON.stringify(part.input, null, 2)}
          </pre>
        )}

        {part.state === "output-available" && (() => {
          const summary = summarize(part.output);
          return (
            <p
              className={
                summary.failed
                  ? "text-fault"
                  : summary.mono
                    ? "font-mono text-[0.8125rem] leading-[1.6] text-ink"
                    : "text-ink"
              }
            >
              {summary.text}
            </p>
          );
        })()}

        {part.state === "output-error" && (
          <p className="text-fault">{part.errorText}</p>
        )}
      </div>
    </details>
  );
}
