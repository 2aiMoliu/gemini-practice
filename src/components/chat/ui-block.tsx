"use client";

import {
  ActionProvider,
  Renderer,
  StateProvider,
  VisibilityProvider,
} from "@json-render/react";
import type { Spec } from "@json-render/core";
import { registry } from "./registry";

/**
 * One UI block.
 *
 * Each block owns its state, visibility, and action context, seeded from the
 * spec's initial state. Blocks in the same Conversation never share state.
 * The providers are required: the stock components throw without them.
 *
 * While `loading` is true, the spec is still streaming: a parent can arrive
 * before its children, and that is not an error.
 */
export function UiBlock({ spec, loading = false }: { spec: Spec; loading?: boolean }) {
  return (
    <div className="ui-block">
      <StateProvider initialState={spec.state ?? {}}>
        <VisibilityProvider>
          <ActionProvider>
            <Renderer spec={spec} registry={registry} loading={loading} />
          </ActionProvider>
        </VisibilityProvider>
      </StateProvider>
    </div>
  );
}
