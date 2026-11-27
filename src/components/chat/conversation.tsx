"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import type { ChatMessage } from "@/lib/chat-types";
import { IconButton } from "./icon-button";
import { Message } from "./message";

type Props = {
  messages: ChatMessage[];
  streaming: boolean;
  error?: Error | undefined;
  onDismissError?: () => void;
  children?: ReactNode;
};

/** The transcript: prompts and answers in order, then a failed Run if there is one. */
export function Conversation({
  messages,
  streaming,
  error,
  onDismissError,
  children,
}: Props) {
  const last = messages[messages.length - 1];

  return (
    <div className="flex flex-1 flex-col justify-end pb-2">
      {messages.map((message) => (
        <Message
          key={message.id}
          message={message}
          streaming={streaming && message.id === last?.id}
        />
      ))}

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start justify-between gap-4 text-[1rem] leading-[1.5] text-fault"
        >
          <p>{error.message}</p>
          {onDismissError && (
            <IconButton label="Dismiss" onClick={onDismissError} className="-mt-1.5 text-fault">
              <X size={16} strokeWidth={1.5} />
            </IconButton>
          )}
        </div>
      )}

      {children}
    </div>
  );
}
