import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  toUIMessageStream,
} from "ai";
import { pipeJsonRender } from "@json-render/core";
import { catalog } from "@/lib/catalog";
import type { ChatMessage } from "@/lib/chat-types";
import { resolveModel } from "@/lib/model";
import { SYSTEM_PROMPT } from "@/lib/prompts";
import { tools } from "@/lib/tools";

/** Upper bound on model steps per Run. Stops a model that loops on tool calls. */
const MAX_STEPS = 8;

/**
 * Text shown to the user when a Run fails (Q15: the user sees what failed).
 * The full error is logged on the server.
 */
function toErrorText(error: unknown): string {
  console.error("[chat] run failed:", error);
  return error instanceof Error ? error.message : String(error);
}

export async function POST(req: Request) {
  // `model` is the visitor's pick from the model picker. Absent: the default.
  const { messages, model } = (await req.json()) as {
    messages: ChatMessage[];
    model?: unknown;
  };

  const stream = createUIMessageStream<ChatMessage>({
    execute: async ({ writer }) => {
      let resolved;
      try {
        resolved = resolveModel(model);
      } catch (error) {
        // Configuration errors reach the user as an error Message, not a 500.
        writer.write({
          type: "error",
          errorText: error instanceof Error ? error.message : String(error),
        });
        return;
      }

      const result = streamText({
        model: resolved.model,
        system: `${SYSTEM_PROMPT}\n\n${catalog.prompt({ mode: "inline" })}`,
        messages: await convertToModelMessages(messages),
        tools,
        stopWhen: stepCountIs(MAX_STEPS),
      });

      // pipeJsonRender turns the model's JSONL patch lines into `data-spec`
      // parts and passes every other chunk through unchanged.
      // onError is required: without it the SDK hides the reason ("An error occurred.").
      writer.merge(
        pipeJsonRender(
          toUIMessageStream({
            stream: result.stream,
            tools,
            onError: toErrorText,
          }),
        ),
      );
    },
    onError: toErrorText,
  });

  return createUIMessageStreamResponse({ stream });
}
