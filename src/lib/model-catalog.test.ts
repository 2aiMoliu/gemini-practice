import { describe, expect, test } from "bun:test";
import fixture from "./__fixtures__/openrouter-models.json";
import {
  assembleModelCatalog,
  chatGoogleModels,
  freeOpenRouterModels,
  listingFailedFor,
  reconcileSelection,
  type ModelConfig,
  type ProviderId,
} from "./model-catalog";

// A real slice of the OpenRouter listing: every :free model, the zero-priced
// decoys (openrouter/free, two Lyria music models) and a few paid models.
const OPENROUTER_LISTING = fixture.data;

describe("freeOpenRouterModels", () => {
  test("keeps the models OpenRouter marks with the :free suffix", () => {
    const free = freeOpenRouterModels(OPENROUTER_LISTING);

    expect(free).toHaveLength(12);
    expect(free).toContain("google/gemma-4-31b-it:free");
    expect(free).toContain("nvidia/nemotron-3.5-lightning:free");
  });

  test("leaves out paid models, the free router, and zero-priced models that cannot chat", () => {
    const free = freeOpenRouterModels(OPENROUTER_LISTING);

    expect(free).not.toContain("anthropic/claude-sonnet-4.5");
    expect(free).not.toContain("openai/gpt-4.1");
    // Zero-priced, but the router itself and music models.
    expect(free).not.toContain("openrouter/free");
    expect(free).not.toContain("google/lyria-3-pro-preview");
    expect(free).not.toContain("google/lyria-3-clip-preview");
  });
});

// The fields that matter from `GET v1beta/models` of the Gemini API.
// Shapes follow the reference at ai.google.dev/api/models.
describe("chatGoogleModels", () => {
  test("keeps the models that support generateContent, without the models/ prefix", () => {
    const chat = chatGoogleModels([
      {
        name: "models/gemini-3.8-flash",
        supportedGenerationMethods: ["generateContent", "countTokens"],
      },
      {
        name: "models/gemini-embedding-001",
        supportedGenerationMethods: ["embedContent"],
      },
      {
        name: "models/imagen-4.0-generate-001",
        supportedGenerationMethods: ["predict"],
      },
      { name: "models/tts-preview" },
    ]);

    expect(chat).toEqual(["gemini-3.8-flash"]);
  });
});

describe("assembleModelCatalog", () => {
  const FREE = freeOpenRouterModels(OPENROUTER_LISTING);
  const defaults: Record<ProviderId, string> = {
    google: "gemini-3.8-flash",
    openrouter: "openrouter/free",
  };

  test("offers only the usable Providers, in provider order, each default first", () => {
    const catalog = assembleModelCatalog({
      usable: ["google", "openrouter"],
      defaults,
      listed: { google: ["gemini-3.8-pro", "gemini-3.8-flash"], openrouter: FREE },
    });

    expect(catalog.map((m) => `${m.provider}/${m.modelId}`)).toEqual([
      "google/gemini-3.8-flash",
      "google/gemini-3.8-pro",
      "openrouter/openrouter/free",
      ...FREE.slice().sort().map((id) => `openrouter/${id}`),
    ]);
    expect(catalog[0].isDefault).toBe(true);
    expect(catalog[1].isDefault).toBe(false);
  });

  test("offers a Provider whose listing failed as its default alone, marked as such", () => {
    const catalog = assembleModelCatalog({
      usable: ["openrouter"],
      defaults,
      listed: { google: ["gemini-3.8-pro"], openrouter: null },
    });

    expect(catalog).toEqual([
      { provider: "openrouter", modelId: "openrouter/free", isDefault: true, listingFailed: true },
    ]);
  });

  test("lists a healthy Provider's default as listed", () => {
    const catalog = assembleModelCatalog({ usable: ["google"], defaults, listed: { google: [] } });

    expect(catalog[0].listingFailed).toBe(false);
  });

  test("lists a default once when the listing also contains it", () => {
    const catalog = assembleModelCatalog({
      usable: ["openrouter"],
      defaults: { ...defaults, openrouter: "nvidia/nemotron-3.5-lightning:free" },
      listed: { openrouter: FREE },
    });

    expect(catalog).toHaveLength(FREE.length);
    expect(catalog[0]).toEqual({
      provider: "openrouter",
      modelId: "nvidia/nemotron-3.5-lightning:free",
      isDefault: true,
      listingFailed: false,
    });
  });

  test("is empty when no Provider is usable", () => {
    expect(assembleModelCatalog({ usable: [], defaults, listed: {} })).toEqual([]);
  });
});

describe("reconcileSelection", () => {
  const catalog = assembleModelCatalog({
    usable: ["google", "openrouter"],
    defaults: { google: "gemini-3.8-flash", openrouter: "openrouter/free" },
    listed: { google: ["gemini-3.8-pro"], openrouter: freeOpenRouterModels(OPENROUTER_LISTING) },
  });

  test("keeps a stored pick that is still in the Model catalog", () => {
    const stored: ModelConfig = {
      provider: "openrouter",
      modelId: "nvidia/nemotron-3.5-lightning:free",
    };

    expect(reconcileSelection(stored, catalog)).toEqual(stored);
    expect(reconcileSelection({ provider: "google", modelId: "gemini-3.8-pro" }, catalog)).toEqual({
      provider: "google",
      modelId: "gemini-3.8-pro",
    });
  });

  test("falls back to the default when the stored Model left the catalog or is not of a usable Provider", () => {
    const fallback: ModelConfig = { provider: "google", modelId: "gemini-3.8-flash" };

    expect(
      reconcileSelection({ provider: "openrouter", modelId: "anthropic/claude-sonnet-4.5" }, catalog),
    ).toEqual(fallback);
    expect(reconcileSelection({ provider: "google", modelId: "gemini-9" }, catalog)).toEqual(
      fallback,
    );
  });

  test("falls back to the default when nothing was stored or the stored value is malformed", () => {
    const fallback: ModelConfig = { provider: "google", modelId: "gemini-3.8-flash" };

    expect(reconcileSelection(null, catalog)).toEqual(fallback);
    expect(reconcileSelection({ provider: "openrouter", modelId: 42 }, catalog)).toEqual<ModelConfig | null>(fallback);
    expect(reconcileSelection({ provider: "anthropic", modelId: "claude" }, catalog)).toEqual<
      ModelConfig | null
    >(
      fallback,
    );
  });

  test("is null when no Provider is usable", () => {
    expect(reconcileSelection({ provider: "google", modelId: "gemini-3.8-flash" }, [])).toBeNull();
  });
});

// A listing that timed out offers the default alone. That is no proof the
// visitor's stored Model is gone, so it must never replace the stored pick.
describe("listingFailedFor", () => {
  const degraded = assembleModelCatalog({
    usable: ["google", "openrouter"],
    defaults: { google: "gemini-3.8-flash", openrouter: "openrouter/free" },
    listed: { google: ["gemini-3.8-pro"], openrouter: null },
  });

  test("is true for the Provider whose listing failed", () => {
    expect(listingFailedFor(degraded, "openrouter")).toBe(true);
  });

  test("is false for a Provider whose listing succeeded, or one not in the catalog", () => {
    expect(listingFailedFor(degraded, "google")).toBe(false);
    expect(listingFailedFor([], "google")).toBe(false);
  });
});
