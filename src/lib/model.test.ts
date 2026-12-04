import { afterEach, describe, expect, test } from "bun:test";
import { ModelConfigError, defaultModelIds, resolveModel } from "./model";

const KEYS = ["GEMINI_API_KEY", "OPENROUTER_API_KEY", "AI_PROVIDER", "MODEL_ID"] as const;

const original = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));

function env(values: Partial<Record<(typeof KEYS)[number], string>>) {
  for (const key of KEYS) delete process.env[key];
  for (const [key, value] of Object.entries(values)) process.env[key] = value;
}

afterEach(() => env(original));

describe("resolveModel", () => {
  test("serves the default of the active Provider when the Run names no Model", () => {
    env({ GEMINI_API_KEY: "g", OPENROUTER_API_KEY: "o" });

    const resolved = resolveModel();

    expect(resolved.provider).toBe("google");
    expect(resolved.modelId).toBe("gemini-3.8-flash");
    expect(resolved.model).toBeDefined();
  });

  test("serves the Model the Run names, on any Provider that has a key", () => {
    env({ GEMINI_API_KEY: "g", OPENROUTER_API_KEY: "o" });

    const resolved = resolveModel({
      provider: "openrouter",
      modelId: "nvidia/nemotron-3.5-lightning:free",
    });

    expect(resolved.provider).toBe("openrouter");
    expect(resolved.modelId).toBe("nvidia/nemotron-3.5-lightning:free");
    expect(resolved.model).toBeDefined();
  });

  test("fails the Run with the missing key named when the Provider has none", () => {
    env({ GEMINI_API_KEY: "g" });

    expect(() =>
      resolveModel({ provider: "openrouter", modelId: "openrouter/free" }),
    ).toThrow(ModelConfigError);
    expect(() =>
      resolveModel({ provider: "openrouter", modelId: "openrouter/free" }),
    ).toThrow(/OPENROUTER_API_KEY/);
  });

  test("fails the Run when the selection is not a Model this app can name", () => {
    env({ GEMINI_API_KEY: "g" });

    for (const selection of [42, { provider: "google" }, { provider: "anthropic", modelId: "x" }, []]) {
      expect(() => resolveModel(selection)).toThrow(ModelConfigError);
    }
  });

  test("fails the Run when no Provider has a key", () => {
    env({});

    expect(() => resolveModel({ provider: "google", modelId: "gemini-3.8-flash" })).toThrow(
      ModelConfigError,
    );
  });

  test("honors MODEL_ID as the default, on the active Provider only", () => {
    env({ GEMINI_API_KEY: "g", OPENROUTER_API_KEY: "o", MODEL_ID: "google/gemini-3.8-pro-preview" });

    expect(resolveModel().modelId).toBe("google/gemini-3.8-pro-preview");
  });

  test("names MODEL_ID as the default of the active Provider alone", () => {
    env({ GEMINI_API_KEY: "g", OPENROUTER_API_KEY: "o", MODEL_ID: "google/gemini-3.8-pro-preview" });

    expect(defaultModelIds()).toEqual({
      google: "google/gemini-3.8-pro-preview",
      openrouter: "openrouter/free",
    });
  });
});
