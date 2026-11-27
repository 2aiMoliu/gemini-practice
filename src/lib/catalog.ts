import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { shadcnComponentDefinitions } from "@json-render/shadcn/catalog";

/**
 * The fixed component catalog the Agent may use for UI blocks.
 * The model can only emit components listed here.
 *
 * Server-safe: this module imports no React code. Both the route handler
 * (for the system prompt) and the client registry (for types) import it.
 */
export const catalog = defineCatalog(schema, {
  components: shadcnComponentDefinitions,
  actions: {},
});
