"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import type { ChatMessage } from "@/lib/chat-types";
import type { ModelConfig } from "@/lib/model";
import { Composer } from "./composer";
import { Conversation } from "./conversation";
import { Footer } from "./footer";

/** Keep the view at the latest line, unless the reader has scrolled up. */
function useStickToEnd(deps: unknown[]) {
  const endRef = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);

  useEffect(() => {
    const onScroll = () => {
      const distance =
        document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      stuck.current = distance < 160;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (stuck.current) endRef.current?.scrollIntoView({ block: "end" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run when the transcript changes
  }, deps);

  return endRef;
}

export function Chat({ model }: { model: ModelConfig | null }) {
  const { messages, sendMessage, stop, status, error, clearError, setMessages } =
    useChat<ChatMessage>();
  const [input, setInput] = useState("");
  const running = status === "submitted" || status === "streaming";
  const empty = messages.length === 0;

  const endRef = useStickToEnd([messages, error]);

  function send() {
    const text = input.trim();
    if (text === "" || running) return;
    clearError();
    void sendMessage({ text });
    setInput("");
  }

  function reset() {
    setMessages([]);
    clearError();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[40rem] flex-col px-6 sm:px-8">
      {/* Short transcripts sit just above the composer; long ones scroll. */}
      <main className={`flex flex-1 flex-col ${empty ? "" : "pt-16"}`}>
        {empty ? null : (
          <Conversation
            messages={messages}
            streaming={running}
            error={error}
            onDismissError={clearError}
          />
        )}
      </main>

      <Composer
        value={input}
        running={running}
        onChange={setInput}
        onSend={send}
        onStop={stop}
      />

      {/* Nothing said yet: equal space above and below the writing line. */}
      {empty && <div aria-hidden className="flex-1" />}

      <Footer model={model} canReset={!empty} onReset={reset} />
      <div ref={endRef} />
    </div>
  );
}
