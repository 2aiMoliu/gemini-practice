import { google } from "@ai-sdk/google";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";
import { cacheLife } from "next/cache";
import {
  DEFAULT_MODEL_ID,
  PROVIDER_ORDER,
  assembleModelCatalog,
  chatGoogleModels,
  freeOpenRouterModels,
  isModelConfig,
  type GoogleListModel,
  type ModelCatalog,
  type ModelConfig,
  type OpenRouterListModel,
  type ProviderId,
} from "./model-catalog";

export interface ResolvedModel extends ModelConfig {
  model: LanguageModel;
}

const API_KEY: Readonly<Record<ProviderId, string>> = {
  google: "GEMINI_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

/** A listing that takes longer than this counts as failed. Chat must not wait on it. */
const LISTING_TIMEOUT_MS = 3000;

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

/**
 * The Providers that have a key, in provider order. AI_PROVIDER, when set,
 * narrows it to that Provider. Empty when no Provider is usable or the
 * configuration is wrong; never throws.
 */
export function usableProviders(): ProviderId[] {
  const withKey = PROVIDER_ORDER.filter((provider) => process.env[API_KEY[provider]]);
  const requested = process.env.AI_PROVIDER?.trim();
  return requested ? withKey.filter((provider) => provider === requested) : withKey;
}

/**
 * The Model each Provider starts on. MODEL_ID, when set, is the default of the
 * active Provider only: an id on one Provider means nothing on the other.
 */
export function defaultModelIds(): Record<ProviderId, string> {
  const defaults = { ...DEFAULT_MODEL_ID };
  const override = process.env.MODEL_ID?.trim();
  const active = usableProviders()[0];
  if (override && active) defaults[active] = override;
  return defaults;
}

/** The default Model: the one MODEL_ID names, else the stock default of the active Provider. */
function defaultModelConfig(): ModelConfig {
  const provider = pickProvider();
  if (provider === null) {
    throw new ModelConfigError(
      "No API key configured. Set GEMINI_API_KEY or OPENROUTER_API_KEY in .env.local, then restart the server.",
    );
  }
  return { provider, modelId: defaultModelIds()[provider] };
}

function languageModelFor(config: ModelConfig): LanguageModel {
  return config.provider === "google"
    ? google(config.modelId)
    : createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY })(config.modelId);
}

/**
 * The Model a Run uses, as a ready-to-call model.
 *
 * With a selection from the model picker, that Model. Without one, the default
 * of the active Provider. Throws ModelConfigError with a message meant for the
 * user when the Model cannot be served; there is no silent fallback, because a
 * visitor who picked a Model must learn that it did not answer.
 */
export function resolveModel(selection?: unknown): ResolvedModel {
  const noPick = selection === undefined || selection === null;
  if (!noPick && !isModelConfig(selection)) {
    throw new ModelConfigError("The model selection is not valid. Pick a model from the catalog.");
  }

  const config = noPick ? defaultModelConfig() : selection;

  if (!process.env[API_KEY[config.provider]]) {
    throw new ModelConfigError(
      `${config.provider}/${config.modelId} needs ${API_KEY[config.provider]}. Set it in .env.local, then restart the server.`,
    );
  }
  return { ...config, model: languageModelFor(config) };
}

/** The free Models OpenRouter serves. The listing is public; no key is sent. */
async function openRouterListing(): Promise<string[]> {
  "use cache";
  cacheLife("hours");

  const response = await fetch("https://openrouter.ai/api/v1/models", {
    signal: AbortSignal.timeout(LISTING_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`OpenRouter listing answered ${response.status}.`);
  const { data } = (await response.json()) as { data: OpenRouterListModel[] };
  return freeOpenRouterModels(data);
}

/** The chat Models the Gemini API serves. One page holds the whole list. */
async function googleListing(): Promise<string[]> {
  "use cache";
  cacheLife("hours");

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
    {
      headers: { "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
      signal: AbortSignal.timeout(LISTING_TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`Google listing answered ${response.status}.`);
  const { models } = (await response.json()) as { models: GoogleListModel[] };
  return chatGoogleModels(models);
}

/**
 * The Model catalog: what the picker offers. Each usable Provider's listing,
 * or its default alone when the listing fails or times out. Never throws.
 */
export async function loadModelCatalog(): Promise<ModelCatalog> {
  const usable = usableProviders();
  const listing = async (provider: ProviderId, load: () => Promise<string[]>) => {
    if (!usable.includes(provider)) return undefined;
    try {
      return await load();
    } catch (error) {
      console.error(`[models] ${provider} listing failed:`, error);
      return null;
    }
  };
  const [google, openrouter] = await Promise.all([
    listing("google", googleListing),
    listing("openrouter", openRouterListing),
  ]);

  return assembleModelCatalog({
    usable,
    defaults: defaultModelIds(),
    listed: { google, openrouter },
  });
}
