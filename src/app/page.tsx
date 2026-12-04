import { Suspense } from "react";
import { connection } from "next/server";
import { Chat } from "@/components/chat/chat";
import { loadModelCatalog } from "@/lib/model";

async function ActiveChat() {
  // Stop prerendering here, so the active Provider and its Model catalog come
  // from the running environment and not from the build.
  await connection();
  const catalog = await loadModelCatalog();
  return <Chat catalog={catalog} />;
}

/**
 * The static shell, shown for a moment before the request-time page streams
 * in. It is the empty page: the writing line, balanced, nothing else.
 */
function ChatShell() {
  return (
    <div
      aria-hidden
      className="mx-auto flex min-h-dvh w-full max-w-[40rem] flex-col px-6 sm:px-8"
    >
      <div className="flex-1" />
      <div className="h-14 border-t border-quiet/40" />
      <div className="flex-1" />
      <div className="h-12" />
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<ChatShell />}>
      <ActiveChat />
    </Suspense>
  );
}
