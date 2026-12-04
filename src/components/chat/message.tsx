"use client";

import { useJsonRenderMessage } from "@json-render/react";
import { SPEC_DATA_PART_TYPE } from "@json-render/core";
import type { InferUITools, ToolUIPart } from "ai";
import type { ChatMessage, ChatTools } from "@/lib/chat-types";
import { Markdown } from "./markdown";
import { ToolStep } from "./tool-step";
import { UiBlock } from "./ui-block";

type Part = ChatMessage["parts"][number];
type ToolPart = ToolUIPart<InferUITools<ChatTools>>;

type Group =
  | { kind: "text"; key: string; text: string }
  | { kind: "part"; index: number; part: Part };

/** Join adjacent text parts into one block; keep every other part in order. */
function groupParts(parts: Part[]): Group[] {
  const groups: Group[] = [];
  parts.forEach((part, index) => {
    if (part.type === "text") {
      const previous = groups[groups.length - 1];
      if (previous?.kind === "text") {
        previous.text += `\n\n${part.text}`;
      } else {
        groups.push({ kind: "text", key: `text-${index}`, text: part.text });
      }
      return;
    }
    groups.push({ kind: "part", index, part });
  });
  return groups;
}

function isToolPart(part: Part): part is ToolPart {
  return part.type.startsWith("tool-");
}

/** A prompt: the user's words, set at the right, quiet. */
function Prompt({ message }: { message: ChatMessage }) {
  const text = message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();
  return (
    <p className="mt-12 ml-auto w-fit max-w-[30rem] text-right text-[1rem] leading-[1.5] whitespace-pre-wrap text-quiet first:mt-0">
      {text}
    </p>
  );
}

/**
 * An answer in part order: text, tool call, UI block.
 *
 * An answer that called tools gets the trace: a rail with one node per call.
 * Spec patches are cumulative, so the merged UI block renders once, at the
 * first `data-spec` part.
 */
function Answer({ message, streaming }: { message: ChatMessage; streaming: boolean }) {
  const { spec, hasSpec } = useJsonRenderMessage(message.parts);
  const firstSpecIndex = message.parts.findIndex(
    (part) => part.type === SPEC_DATA_PART_TYPE,
  );
  const groups = groupParts(message.parts);
  const hasTrace = message.parts.some(isToolPart);
  // Reasoning and step markers are not shown, so a reply can end with nothing written.
  const hasWritten = groups.some((group) =>
    group.kind === "text"
      ? group.text !== ""
      : group.part.type === SPEC_DATA_PART_TYPE,
  );
  // A running node already shows that the Agent works. The dots take over
  // when the node is done and no text has started yet.
  const hasRunningTool = message.parts.some(
    (part) => isToolPart(part) && part.state !== "output-available" && part.state !== "output-error",
  );

  return (
    <article className={`mt-3 ${hasTrace ? "trace" : ""}`}>
      {groups.map((group) => {
        if (group.kind === "text") {
          if (group.text === "" && !streaming) return null;
          return (
            <Markdown key={group.key} streaming={streaming}>
              {group.text}
            </Markdown>
          );
        }

        const { part, index } = group;

        if (part.type === SPEC_DATA_PART_TYPE) {
          if (index !== firstSpecIndex || !hasSpec || !spec) return null;
          return (
            <div key={part.id ?? index} className="my-4">
              <UiBlock spec={spec} loading={streaming} />
            </div>
          );
        }

        if (isToolPart(part)) {
          return <ToolStep key={part.toolCallId} part={part} />;
        }

        return null;
      })}

      {streaming && !hasWritten && !hasRunningTool && (
        <p className="text-[1.125rem] leading-[1.5]">
          <span className="run-dots" aria-hidden>
            <span className="run-dot" />
            <span className="run-dot" />
          </span>
          <span className="sr-only">Working</span>
        </p>
      )}

      {!streaming && !hasWritten && message.parts.every((part) => !isToolPart(part)) && (
        <p className="text-[1.125rem] text-quiet" aria-label="The agent returned no text">
          <span aria-hidden>—</span>
        </p>
      )}
    </article>
  );
}

export function Message({
  message,
  streaming,
}: {
  message: ChatMessage;
  streaming: boolean;
}) {
  return message.role === "user" ? (
    <Prompt message={message} />
  ) : (
    <Answer message={message} streaming={streaming} />
  );
}
