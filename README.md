# Agent Chat

A chat application where you talk to an **Agent** that calls **Tools** during a **Run** and can put **UI blocks** in its reply. Terms are defined in [GLOSSARY.md](./GLOSSARY.md). The interface and its rules are in [docs/design.md](./docs/design.md).

Stack: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4, Vercel AI SDK 7, [json-render](https://json-render.dev) in inline mode, bun.

## Setup

1. `bun install`
2. `cp .env.example .env.local` and set at least one API key (see below).
3. `bun run dev`, then open http://localhost:3000

## Provider and model

The server picks the **Provider** from the keys in the environment. The status line under the composer is the **model picker**: it names the active Provider and Model, and pressed, opens the Model catalog above it.

The catalog comes from the Providers themselves, fetched when the page loads and cached for an hour. Each usable Provider is a group: its default first, then its Models. OpenRouter offers the models marked `:free` (zero price alone is not enough: the router and music models are zero-priced too). Google offers the models that support `generateContent`. A listing that fails or times out leaves that Provider's default alone, so chat never waits on it.

The pick is kept in the browser (`localStorage`). It applies from the next Run and rides with each Run's request body (`model`). A Run in flight keeps the Model it started with. A stored pick whose Model left the catalog, or whose Provider lost its key, falls back to the default. A pick the server cannot serve fails that Run with an error Message that names the missing key; nothing falls back silently.

| Key present          | Provider   | Default model                       |
| -------------------- | ---------- | ----------------------------------- |
| `GEMINI_API_KEY`     | google     | `gemini-3.8-flash`                  |
| `OPENROUTER_API_KEY` | openrouter | `openrouter/free` (router, no cost) |
| both                 | google     | unless `AI_PROVIDER=openrouter`     |
| neither              | none       | each Run returns an error Message   |

Optional overrides:

- `AI_PROVIDER`: `google` or `openrouter`. Needed only when both keys are set.
- `MODEL_ID`: any model id of the active Provider, for example `gemini-3.8-flash` on google (no prefix: the Gemini API takes the bare id) or `anthropic/claude-sonnet-4.5` on OpenRouter. It is the entry the picker starts on when the visitor has not picked a Model. It applies to the active Provider alone.

Notes from testing:

- OpenRouter has no free Gemini model. `openrouter/free` routes each request to some free model, so results differ between requests. For steady UI blocks, set `MODEL_ID` to one fixed model.
- Environment values are read at request time, so a changed `.env.local` needs only a server restart, not a rebuild.

## What this slice does

- One Conversation per page load, kept in memory. The compose icon starts a new one.
- The status line is the model picker: the Provider's catalog, grouped by Provider and, where ids name one, by author (the prefix before the slash). Keyboard: Enter, Space or an arrow opens, arrows, Home and End move, Enter or Space picks, Escape or Tab closes.
- The Agent loop runs in `src/app/api/chat/route.ts`, with a limit of 8 model steps per Run.
- One demo tool, `get_current_time`, proves the loop: model step → tool call → tool result → model step.
- A tool that fails returns its error to the Agent as the tool result. The Agent can recover or explain.
- A Provider or stream error shows in the page's only color, red. Text that already streamed stays. No auto-retry.
- Agent text renders as markdown with code blocks (no syntax highlighting).
- A Run that called tools leaves a trace: a rail beside the reply with one node per call. A node is filled when the call is done, hollow while it runs, red when it failed. Open it to see the result.
- **Stop** (the square) aborts the Run. Text that already streamed stays.
- The empty field says what it is for in the visitor's own language first, then fades through eleven more. It pauses while the field is focused and stays still under reduced motion.
- UI blocks: the model writes JSON patches inside its reply. `pipeJsonRender` turns them into `data-spec` parts and the client renders them from the stock component catalog (`@json-render/shadcn`, 36 components). Text-only replies are allowed.
- Model reasoning parts arrive in the stream and are not shown.

## Not in this slice

Database and stored history, conversation list, auth, syntax highlighting, custom catalog components, interactive UI blocks (`on.press` actions routed to Tools, state binding sent back to the server). Also not here: recording on each Message which Model made it, and a search field in the picker.

## Layout

```
src/
  app/
    api/chat/route.ts       Agent loop: model, system prompt, tools, stream
    page.tsx                Resolves the active model at request time, renders Chat
    design-preview/         Dev only: every state with fixed content, for design review; /picker is the open picker
  lib/
    catalog.ts              Component catalog the Agent may use (server-safe)
    model-catalog.ts        Model catalog: the free and chat rules, assembly, a stored pick reconciled. Pure, shared by server and client
    model.ts                Server: Provider and Model resolution, the cached Provider listings
    tools.ts                Tools
    chat-types.ts           Message type shared by server and client
  components/chat/
    chat.tsx                State: useChat, send, stop, new chat, scroll
    conversation.tsx        The transcript, then a failed Run if there is one
    message.tsx             A prompt, or an answer in part order: text, tool call, UI block
    tool-step.tsx           One tool call on the trace
    ui-block.tsx            One UI block, with its own providers and loading flag
    registry.ts             React implementations of the catalog (client only)
    composer.tsx            The writing line: textarea, Stop, Send
    placeholder.tsx         What the empty line is for, in twelve languages
    footer.tsx              Status line (the model picker) and New chat
    model-picker.tsx        The status line as a listbox of the Model catalog
    icon-button.tsx         An icon-only control
    markdown.tsx            Markdown renderer
scripts/
  design-snapshot.ts        Saves a page as one HTML file with the real fonts, for review
```

## Scripts

| Command                        | Purpose                                            |
| ------------------------------ | -------------------------------------------------- |
| `bun run dev`                  | Dev server                                         |
| `bun check`                    | Type check (app)                                   |
| `bunx tsc -p scripts/tsconfig` | Type check (scripts, with Bun types)               |
| `bun run lint`                 | ESLint                                             |
| `bun test`                     | Unit tests (bun:test), beside the code they test   |
| `bun run build`                | Production build                                   |
| `bun run start`                | Production server                                  |
| `bun run design:snapshot`      | Snapshot a page for design review, see design.md   |

The Next.js dev-tools indicator sits in the top-right corner (`devIndicators` in `next.config.ts`), because the default bottom-left corner covered the composer. It shows only under `next dev`.

The fixture pages under `/design-preview` exist only in a build made with `DESIGN_PREVIEW=1`. A normal build answers 404 there.

## Deployment

The folder is linked to the Vercel project `2ai-moliu/agent-chat`, which is connected to the GitHub repository. A push to `main` makes a production deployment; other branches make preview deployments.

```sh
vercel env add OPENROUTER_API_KEY production   # once per environment
vercel deploy                                  # or push to main
```

The Vercel project needs the same variables as `.env.local`. Vercel Authentication is on by default for new projects: visitors then need a Vercel login. To let anyone open the production URL, set Deployment Protection to Standard Protection in the project settings.
