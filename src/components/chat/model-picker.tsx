"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { PROVIDER_ORDER, type CatalogModel, type ModelCatalog, type ModelConfig } from "@/lib/model-catalog";

type Props = {
  catalog: ModelCatalog;
  selection: ModelConfig | null;
  onSelect: (selection: ModelConfig) => void;
  /** Design review only: start open. */
  defaultOpen?: boolean;
};

/** The status line: which Provider serves which Model. */
export function ModelLabel({ selection }: { selection: ModelConfig | null }) {
  return selection ? (
    <>
      <span className="text-quiet">{selection.provider}</span>
      <span className="truncate">{selection.modelId}</span>
    </>
  ) : (
    <span className="text-quiet">No API key</span>
  );
}

const isCurrent = (entry: CatalogModel, selection: ModelConfig | null) =>
  selection?.provider === entry.provider && selection.modelId === entry.modelId;

/** The author behind a Model id, as OpenRouter names it: `nvidia` in `nvidia/nemotron-3.5-lightning:free`. Null without a slash: Google's ids name no author. */
function authorOf(modelId: string): string | null {
  const slash = modelId.indexOf("/");
  return slash === -1 ? null : modelId.slice(0, slash);
}

/**
 * The status line as a control. Press it to open the Model catalog above it,
 * one group per Provider, each default above a hairline. The current Model is
 * marked by a filled node, as a finished tool call is.
 *
 * Keys: Enter, Space, or an arrow opens. Arrows, Home and End move. Enter or
 * Space picks. Escape closes and returns to the line. Tab or a click elsewhere
 * closes.
 */
export function ModelPicker({ catalog, selection, onSelect, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const headingIds = useId();

  // One group per Provider. In it, the default, then the rest clustered by
  // author: the id's prefix before the slash.
  const groups = PROVIDER_ORDER.map((provider, groupIndex) => {
    const entries = catalog
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => entry.provider === provider);
    const [head, ...rest] = entries;
    // Authors are labelled only when there is more than one to tell apart.
    const authors = [
      ...new Set(rest.map(({ entry }) => authorOf(entry.modelId)).filter((a) => a !== null)),
    ];
    const labelled = authors.length > 1;
    const authorKeys = [...authors, null];
    return {
      provider,
      key: `${headingIds}-${groupIndex}`,
      head,
      clusters: authorKeys
        .map((author, authorIndex) => ({
          author,
          label: labelled && author !== null ? author : null,
          key: `${headingIds}-${groupIndex}-${authorIndex}`,
          entries: rest.filter(({ entry }) => authorOf(entry.modelId) === author),
        }))
        .filter((cluster) => cluster.entries.length > 0),
    };
  }).filter((group) => group.head);

  function openList(focusIndex?: number) {
    setOpen(true);
    const target = focusIndex ?? Math.max(0, catalog.findIndex((entry) => isCurrent(entry, selection)));
    // The option exists after the next render only.
    requestAnimationFrame(() => document.getElementById(`${listId}-${target}`)?.focus());
  }

  function close(restoreFocus = true) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function choose(index: number) {
    const entry = catalog[index];
    if (entry) onSelect({ provider: entry.provider, modelId: entry.modelId });
    close();
  }

  // A click elsewhere closes. Focus leaving by keyboard is handled by onFocusOut.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openList(event.key === "ArrowUp" ? catalog.length - 1 : undefined);
    } else if (event.key === "Escape" && open) {
      // The line keeps focus when opened by mouse; Escape still closes.
      event.preventDefault();
      close(false);
    }
  }

  function move(event: KeyboardEvent<HTMLDivElement>, index: number) {
    let next: number | null = null;
    switch (event.key) {
      case "ArrowDown":
        next = (index + 1) % catalog.length;
        break;
      case "ArrowUp":
        next = (index - 1 + catalog.length) % catalog.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = catalog.length - 1;
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(index);
        return;
      case "Escape":
        event.preventDefault();
        close();
        return;
      default:
        return;
    }
    event.preventDefault();
    document.getElementById(`${listId}-${next}`)?.focus();
  }

  return (
    <div
      ref={rootRef}
      className="relative min-w-0"
      onBlur={(event) => {
        // onBlur bubbles in React: any focus leaving the picker for elsewhere closes it.
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        data-testid="model-label"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKeyDown}
        className="flex min-w-0 items-baseline gap-2 text-left text-[0.8125rem] leading-none text-ink transition-opacity duration-150 hover:opacity-55"
      >
        <ModelLabel selection={selection} />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Model"
          className="absolute bottom-full left-0 z-10 mb-3 max-h-80 w-80 max-w-[calc(100vw-3rem)] overflow-y-auto border border-line bg-paper py-1 sm:max-w-[calc(25rem-4rem)]"
        >
          {groups.map((group) => {
            const option = ({ entry, index }: { entry: CatalogModel; index: number }) => {
              const current = isCurrent(entry, selection);
              return (
                <div
                  key={entry.modelId}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={current}
                  tabIndex={-1}
                  onClick={() => choose(index)}
                  onKeyDown={(event) => move(event, index)}
                  className={`flex cursor-pointer items-baseline gap-2 px-3 py-1.5 text-[0.8125rem] leading-none outline-none hover:bg-wash focus:bg-wash ${current ? "text-ink" : "text-quiet"}`}
                >
                  <span aria-hidden className="w-2 shrink-0 text-center text-[0.5rem] leading-none">
                    {current ? "●" : ""}
                  </span>
                  <span className="truncate">{entry.modelId}</span>
                </div>
              );
            };
            return (
              <div key={group.provider} role="group" aria-labelledby={group.key}>
                <div
                  id={group.key}
                  className="px-3 pb-1 pt-2 text-[0.6875rem] uppercase tracking-wider text-quiet"
                >
                  {group.provider}
                </div>
                {option(group.head)}
                {group.clusters.map((cluster, clusterIndex) => (
                  <div
                    key={cluster.key}
                    role="group"
                    aria-labelledby={cluster.label !== null ? cluster.key : undefined}
                  >
                    {clusterIndex === 0 && <div aria-hidden className="my-1 border-t border-line" />}
                    {cluster.label !== null && (
                      <div id={cluster.key} className="px-3 pb-0.5 pt-1.5 text-[0.6875rem] leading-none text-quiet">
                        {cluster.label}
                      </div>
                    )}
                    {cluster.entries.map(option)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
