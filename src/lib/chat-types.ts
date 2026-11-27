import type { InferUITools, UIMessage } from "ai";
import type { SpecDataPart } from "@json-render/core";
import type { tools } from "./tools";

export type ChatTools = typeof tools;

/** The message shape used on both sides of `/api/chat`. */
export type ChatMessage = UIMessage<
  unknown,
  { spec: SpecDataPart },
  InferUITools<ChatTools>
>;
