import { google } from "@ai-sdk/google";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";

export type ProviderId = "google" | "openrouter";

export interface ModelConfig {
  provider: ProviderId;
  modelId: string;
}

export interface ResolvedModel extends ModelConfig {
  model: LanguageModel;
}

const DEFAULT_MODEL_ID: Record<ProviderId, string> = {
  google: "gemini-3.8-flash",
  openrouter: "openrouter/free",
};

/** Thrown when the environment does not name exactly one usable Provider. */
export class ModelConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelConfigError";
  }
}

function pickProvider(): ProviderId | null {
  const hasGoogle = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);
  const requested = process.env.AI_PROVIDER?.trim();

  if (requested !== undefined && requested !== "") {
    if (requested !== "google" && requested !== "openrouter") {
      throw new ModelConfigError(
        `AI_PROVIDER is "${requested}". Set it to "google" or "openrouter", or leave it empty.`,
      );
    }
    const hasKey = requested === "google" ? hasGoogle : hasOpenRouter;
    if (!hasKey) {
      const key = requested === "google" ? "GEMINI_API_KEY" : "OPENROUTER_API_KEY";
      throw new ModelConfigError(`AI_PROVIDER is "${requested}" but ${key} is not set.`);
    }
    return requested;
  }

  // Both keys present: google is the first-party route, so it wins.
  if (hasGoogle) return "google";
  if (hasOpenRouter) return "openrouter";
  return null;
}

function modelIdFor(provider: ProviderId): string {
  const override = process.env.MODEL_ID?.trim();
  return override || DEFAULT_MODEL_ID[provider];
}

/**
 * The active Provider and Model, or null when no API key is configured.
 * Never throws. Used for the header label.
 */
export function describeModel(): ModelConfig | null {
  try {
    const provider = pickProvider();
    return provider ? { provider, modelId: modelIdFor(provider) } : null;
  } catch (error) {
    if (error instanceof ModelConfigError) return null;
    throw error;
  }
}

/**
 * The active Provider and Model as a ready-to-call model.
 * Throws ModelConfigError with a message meant for the user.
 */
export function resolveModel(): ResolvedModel {
  const provider = pickProvider();
  if (provider === null) {
    throw new ModelConfigError(
      "No API key configured. Set GEMINI_API_KEY or OPENROUTER_API_KEY in .env.local, then restart the server.",
    );
  }
  const modelId = modelIdFor(provider);
  const model =
    provider === "google"
      ? google(modelId)
      : createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY })(modelId);
  return { provider, modelId, model };
}
