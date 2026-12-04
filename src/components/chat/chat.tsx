"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useChat } from "@ai-sdk/react";
import type { ChatMessage } from "@/lib/chat-types";
import {
  listingFailedFor,
  reconcileSelection,
  type ModelCatalog,
  type ModelConfig,
} from "@/lib/model-catalog";
import { Composer } from "./composer";
import { Conversation } from "./conversation";
import { Footer } from "./footer";

/** Where the visitor's pick is kept, so it survives the next visit. */
const SELECTION_KEY = "agent-chat.model";

/** Tells this tab that the pick changed; the `storage` event tells the others. */
const SELECTION_EVENT = "agent-chat:model";

function subscribeToSelection(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SELECTION_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SELECTION_EVENT, onChange);
  };
}

/** The raw stored value. A string, so the snapshot is stable between renders. */
function readStoredSelection(): string | null {
  return localStorage.getItem(SELECTION_KEY);
}

function storeSelection(selection: ModelConfig) {
  localStorage.setItem(SELECTION_KEY, JSON.stringify(selection));
  window.dispatchEvent(new Event(SELECTION_EVENT));
}

function parseStoredSelection(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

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

export function Chat({ catalog }: { catalog: ModelCatalog }) {
  const { messages, sendMessage, stop, status, error, clearError, setMessages } =
    useChat<ChatMessage>();
  const [input, setInput] = useState("");
  // The Model the next Run uses: the stored pick, or the default when the pick
  // left the Model catalog or its Provider lost its key.
  const stored = useSyncExternalStore(subscribeToSelection, readStoredSelection, () => null);
  const selection = useMemo(
    () => reconcileSelection(parseStoredSelection(stored), catalog),
    [stored, catalog],
  );
  const running = status === "submitted" || status === "streaming";
  const empty = messages.length === 0;

  const endRef = useStickToEnd([messages, error]);

  // A stale stored pick is replaced by what it resolved to, the default. Two
  // guards: on the first render the snapshot is still the server's null, and
  // nothing must be written then; and a failed listing offers the default
  // alone, which is no proof the pick is gone.
  useEffect(() => {
    if (
      selection &&
      stored !== null &&
      !listingFailedFor(catalog, selection.provider) &&
      stored !== JSON.stringify(selection)
    ) {
      storeSelection(selection);
    }
  }, [selection, stored, catalog]);

  function send() {
    const text = input.trim();
    if (text === "" || running) return;
    clearError();
    // The picked Model rides with the Run. It applies from this Run on; one in
    // flight keeps the Model it started with.
    void sendMessage({ text }, { body: { model: selection } });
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

      <Footer
        catalog={catalog}
        selection={selection}
        onSelect={storeSelection}
        canReset={!empty}
        onReset={reset}
      />
      <div ref={endRef} />
    </div>
  );
}
