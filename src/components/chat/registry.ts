"use client";

import { defineRegistry } from "@json-render/react";
import { shadcnComponents } from "@json-render/shadcn";
import { catalog } from "@/lib/catalog";

/**
 * React implementations for every component in the catalog.
 * Client-only: imports the stock shadcn-style components.
 */
export const { registry } = defineRegistry(catalog, {
  components: shadcnComponents,
});
