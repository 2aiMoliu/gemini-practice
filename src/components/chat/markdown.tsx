"use client";

import type { ComponentProps } from "react";
import ReactMarkdown from "react-markdown";

function ExternalLink(props: ComponentProps<"a">) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}

export function Markdown({
  children,
  streaming = false,
}: {
  children: string;
  streaming?: boolean;
}) {
  return (
    <div className={`markdown${streaming ? " markdown-streaming" : ""}`}>
      <ReactMarkdown components={{ a: ExternalLink }}>{children}</ReactMarkdown>
    </div>
  );
}
