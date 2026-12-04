"use client";

// Temporary fixture content for design review. Shows every state with fixed content.
import { useState } from "react";
import type { ChatMessage } from "@/lib/chat-types";
import {
  assembleModelCatalog,
  freeOpenRouterModels,
  type ModelCatalog,
  type ModelConfig,
} from "@/lib/model-catalog";
import openRouterListing from "@/lib/__fixtures__/openrouter-models.json";
import { Composer } from "@/components/chat/composer";
import { Conversation } from "@/components/chat/conversation";
import { Footer } from "@/components/chat/footer";

const patch = (path: string, value: unknown): ChatMessage["parts"][number] => ({
  type: "data-spec",
  data: { type: "patch", patch: { op: "add", path, value } } as never,
});

const user = (id: string, text: string): ChatMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});

const doneTool = {
  type: "tool-get_current_time",
  toolCallId: "call-1",
  state: "output-available",
  input: {},
  output: {
    ok: true,
    iso: "2026-11-27T05:02:40.012Z",
    readable: "Friday, November 27, 2026 at 2:02:40 PM",
    timeZone: "Asia/Tokyo",
  },
} as const;

const MESSAGES: ChatMessage[] = [
  user("u1", "What time is it now?"),
  {
    id: "a1",
    role: "assistant",
    parts: [
      { type: "step-start" },
      doneTool,
      { type: "step-start" },
      {
        type: "text",
        text: "It is **2:02 PM on Friday**, November 27, in Tokyo. Your server runs in the `Asia/Tokyo` zone.",
        state: "done",
      },
    ],
  },
  user("u2", "Show me the eight planets."),
  {
    id: "a2",
    role: "assistant",
    parts: [
      { type: "step-start" },
      { type: "text", text: "Here they are, by distance from the Sun.", state: "done" },
      patch("/root", "root"),
      patch("/elements/root", {
        type: "Card",
        props: { title: "The eight planets" },
        children: ["planets"],
      }),
      patch("/elements/planets", {
        type: "Table",
        props: {
          columns: ["Planet", "Diameter (km)", "Distance (million km)"],
          rows: [
            ["Mercury", "4,879", "57.9"],
            ["Venus", "12,104", "108.2"],
            ["Earth", "12,742", "149.6"],
            ["Mars", "6,779", "227.9"],
          ],
        },
      }),
    ],
  },
  user("u3", "Write a one-line script that prints the time."),
  {
    id: "a3",
    role: "assistant",
    parts: [
      { type: "step-start" },
      {
        type: "text",
        text: "In a shell:\n\n```sh\ndate '+%H:%M %Z'\n```\n\nOr in Node:\n\n1. Save the file.\n2. Run it.\n\n```js\nconsole.log(new Date().toLocaleTimeString())\n```",
        state: "done",
      },
    ],
  },
  user("u4", "What time is it now?"),
  {
    id: "a4",
    role: "assistant",
    parts: [
      { type: "step-start" },
      { ...doneTool, toolCallId: "call-2", state: "input-available", output: undefined },
      { type: "step-start" },
    ],
  },
  user("u5", "Sum it up in one sentence."),
  {
    id: "a5",
    role: "assistant",
    parts: [
      { type: "step-start" },
      { type: "text", text: "It is early afternoon on Friday in Tokyo, and the server that answers you lives there", state: "streaming" },
    ],
  },
];

// Both Providers usable: Google's listing as the API returns it, OpenRouter's
// as recorded in the fixture.
const CATALOG: ModelCatalog = assembleModelCatalog({
  usable: ["google", "openrouter"],
  defaults: { google: "gemini-3.8-flash", openrouter: "openrouter/free" },
  listed: {
    google: ["gemini-3.8-flash", "gemini-3.8-pro-preview", "gemini-embedding-001"],
    openrouter: freeOpenRouterModels(openRouterListing.data),
  },
});
const SELECTION: ModelConfig = { provider: "openrouter", modelId: "openrouter/free" };

export function Fixture({ empty, pickerOpen = false }: { empty: boolean; pickerOpen?: boolean }) {
  const [value, setValue] = useState("");

  if (empty) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[40rem] flex-col px-6 sm:px-8">
        <div aria-hidden className="flex-1" />
        <Composer value={value} running={false} onChange={setValue} onSend={() => {}} onStop={() => {}} />
        <div aria-hidden className="flex-1" />
        <Footer
          catalog={CATALOG}
          selection={SELECTION}
          onSelect={() => {}}
          pickerOpen={pickerOpen}
          canReset={false}
          onReset={() => {}}
        />
        <div />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[40rem] flex-col px-6 sm:px-8">
      <main className="flex flex-1 flex-col pt-16">
        <Conversation
          messages={MESSAGES}
          streaming
          error={new Error("No API key configured. Set GEMINI_API_KEY or OPENROUTER_API_KEY in .env.local, then restart the server.")}
        />
      </main>
      <Composer value={value} running onChange={setValue} onSend={() => {}} onStop={() => {}} />
      <Footer catalog={CATALOG} selection={SELECTION} onSelect={() => {}} canReset onReset={() => {}} />
      <div />
    </div>
  );
}
