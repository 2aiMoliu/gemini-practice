import { tool } from "ai";
import { z } from "zod";

/**
 * Tools the Agent may call during a Run.
 *
 * A tool that fails never fails the Run: the failure is returned to the
 * Agent as the tool result, so the model can recover or explain.
 */
export const tools = {
  get_current_time: tool({
    description:
      "Get the current date and time on the server. Returns ISO 8601, a readable form, and the time zone.",
    inputSchema: z.object({}),
    execute: async () => {
      try {
        const now = new Date();
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return {
          ok: true as const,
          iso: now.toISOString(),
          readable: now.toLocaleString("en-US", {
            dateStyle: "full",
            timeStyle: "long",
          }),
          timeZone,
        };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
  }),
};

export type GetCurrentTimeOutput =
  | { ok: true; iso: string; readable: string; timeZone: string }
  | { ok: false; error: string };
