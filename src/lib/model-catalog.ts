/** The services that can serve a Model here. First usable one wins as the default. */
export type ProviderId = "google" | "openrouter";

export const PROVIDER_ORDER: readonly ProviderId[] = ["google", "openrouter"];

/** The Model each Provider starts on when MODEL_ID does not name one. */
export const DEFAULT_MODEL_ID: Readonly<Record<ProviderId, string>> = {
  google: "gemini-3.8-flash",
  openrouter: "openrouter/free",
};

/** One Model, as the visitor picks it and as a Run names it. */
export interface ModelConfig {
  provider: ProviderId;
  modelId: string;
}

/** One entry of the Model catalog. */
export interface CatalogModel extends ModelConfig {
  /** The entry a visitor starts on when they have not picked a Model. */
  isDefault: boolean;
  /** The Provider's listing failed, so the catalog offers its default alone. */
  listingFailed: boolean;
}

/**
 * The Models each usable Provider offers, in provider order. Within a Provider
 * the default comes first, then the rest by id. Never empty while a Provider
 * is usable: a Provider whose listing failed offers its default alone.
 */
export type ModelCatalog = CatalogModel[];

export interface ModelCatalogSource {
  /** The Providers whose API key is present. */
  usable: readonly ProviderId[];
  defaults: Readonly<Record<ProviderId, string>>;
  /** The listed Model ids per Provider. Absent or null when the listing failed. */
  listed: Readonly<Partial<Record<ProviderId, readonly string[] | null>>>;
}

/** The fields read from one entry of `GET https://openrouter.ai/api/v1/models`. */
export interface OpenRouterListModel {
  id: string;
  pricing: { prompt: string; completion: string };
}

/** The fields read from one entry of `GET v1beta/models` of the Gemini API. */
export interface GoogleListModel {
  name: string;
  supportedGenerationMethods?: string[];
}

/**
 * The Models OpenRouter serves for free. OpenRouter marks them with a `:free`
 * suffix; zero pricing alone is not enough, because the router (`openrouter/free`)
 * and non-chat models such as Lyria are zero-priced too.
 */
export function freeOpenRouterModels(listing: readonly OpenRouterListModel[]): string[] {
  return listing.filter((model) => model.id.endsWith(":free")).map((model) => model.id);
}

/** The Models the Gemini API serves for chat, as ids without the `models/` prefix. */
export function chatGoogleModels(listing: readonly GoogleListModel[]): string[] {
  return listing
    .filter((model) => model.supportedGenerationMethods?.includes("generateContent"))
    .map((model) => model.name.replace(/^models\//, ""));
}

export function assembleModelCatalog(source: ModelCatalogSource): ModelCatalog {
  return PROVIDER_ORDER.filter((provider) => source.usable.includes(provider)).flatMap(
    (provider) => {
      const defaultModelId = source.defaults[provider];
      const listed = source.listed[provider] ?? [];
      const rest = listed
        .filter((modelId) => modelId !== defaultModelId)
        .slice()
        .sort();
      return [defaultModelId, ...rest].map((modelId, index) => ({
        provider,
        modelId,
        isDefault: index === 0,
        listingFailed: source.listed[provider] === null,
      }));
    },
  );
}

/**
 * Whether the Provider's listing failed. The catalog then offers its default
 * alone, which proves nothing about the Provider's other Models: a stored pick
 * of that Provider must be kept, not replaced by the default.
 */
export function listingFailedFor(catalog: ModelCatalog, provider: ProviderId): boolean {
  return catalog.some((entry) => entry.provider === provider && entry.listingFailed);
}

/** True when the value is shaped like a Model the app can name. */
export function isModelConfig(value: unknown): value is ModelConfig {
  if (typeof value !== "object" || value === null) return false;
  const { provider, modelId } = value as Record<string, unknown>;
  return (
    PROVIDER_ORDER.includes(provider as ProviderId) &&
    typeof modelId === "string" &&
    modelId !== ""
  );
}

/**
 * The Model the visitor's stored pick resolves to: the pick itself when the
 * Model catalog still offers it, else the default. Null when nothing is usable.
 */
export function reconcileSelection(stored: unknown, catalog: ModelCatalog): ModelConfig | null {
  if (isModelConfig(stored)) {
    const kept = catalog.find(
      (entry) => entry.provider === stored.provider && entry.modelId === stored.modelId,
    );
    if (kept) return { provider: kept.provider, modelId: kept.modelId };
  }
  const fallback = catalog[0];
  return fallback ? { provider: fallback.provider, modelId: fallback.modelId } : null;
}
