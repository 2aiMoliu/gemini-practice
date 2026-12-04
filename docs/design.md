# Design

The interface for one person watching an agent work: think, call a tool, answer, sometimes build a small UI.

## Principles

1. **The page is the transcript.** No bubbles, cards, header or title. Replies are typeset text.
2. **Structure only when there is structure.** A Run that called tools leaves a thin rail with one node per call. A plain reply is just text.
3. **Monochrome until something is wrong.** The only color is the error red.
4. **Motion only where something is alive.** The run dots, a running node.
5. **Words only when they do a job.** Controls are icons with labels for assistive technology. A tool call shows its name and nothing more until it is opened.

## Tokens

| Token  | Light     | Dark      | Use                                   |
| ------ | --------- | --------- | ------------------------------------- |
| Paper  | `#FFFFFF` | `#000000` | Background                            |
| Ink    | `#000000` | `#FFFFFF` | Text, filled nodes, controls          |
| Quiet  | `#767676` | `#9A9A9A` | Prompts, tool names, status, the rail |
| Line   | `#E6E6E6` | `#262626` | Hairlines inside generated UI blocks  |
| Wash   | `#F2F2F2` | `#161616` | Code blocks, inline code              |
| Fault  | `#B42318` | `#FF8A7A` | Errors only                           |

The writing rule (the top border of the composer) is Quiet at 40%. It is the one line on the empty page, so it is stronger than a hairline.

All tokens are defined in `src/app/globals.css`. The shadcn-style names (`--background`, `--primary`, …) map to these six, because the stock UI-block components read them.

## Type

- **Newsreader**, a text serif with an optical-size axis, for everything that is said: replies at 18px/1.5, prompts at 16px, tool names at 15px, status at 13px, the picker's group headings at 11px.
- **IBM Plex Mono** at 13px for code and raw tool data.
- **Noto Sans JP, SC, KR, Arabic, Devanagari** for the placeholder lines in those scripts. Browsers download only the slice a line uses.

One voice for the agent's prose, the user's prompts and the interface. Generated UI blocks inherit it too.

## Layout

One column, 40rem wide, centered, 24px side padding (32px from 640px).

```
                                                     what time is it now?
  │
  ●  get current time
  │
  │  It's 2:02 PM on Friday in Tokyo.
  ───────────────────────────────────────────────────────────────
  openrouter  openrouter/free                                          [new chat]
```

- Replies left. Prompts right and quiet.
- The composer is a single rule with the text on it. Enter sends, Shift+Enter breaks the line.
- The status row under it names the Provider and the Model. Pressed, it opens the Model catalog above it: one group per Provider, the default first above a hairline, marked by a filled node as a finished tool call is. It also holds the only other control.
- Empty page: the rule sits a little above the center, with equal space above and below. The static shell that streams before the page is the same line.

## Review loop

The fixture pages show every state with fixed content. They exist only in a build made with `DESIGN_PREVIEW=1`; a normal build answers 404 there.

- `/design-preview`: a finished Run with a tool call, a UI block, markdown with code, a running tool, streaming text, a failed Run.
- `/design-preview/empty`: the empty page.
- `/design-preview/picker`: the empty page with the model picker open.

To look at them away from the server, with the real fonts:

```sh
DESIGN_PREVIEW=1 bun run build && bunx next start -p 3111 &
bun run design:snapshot http://localhost:3111/design-preview /tmp/preview.html
```

## Notes from the passes

- Tried and kept: the Run trace (rail + node). It is the one bold element.
- Tried and dropped: the title "Agent Chat", the empty-state pitch and example prompts, a box around the composer, a mono font for the model label, a middle dot between Provider and Model. Each was text or chrome that did no work.
- Checked and dropped: a third typeface (a sans) for generated UI blocks. They already sit in the serif voice, and no stock component asks for a sans.
- Learned: Tailwind v4 does not scan `node_modules`, so the stock components were half-styled until `@source` pointed at them. Any new component package needs the same line.
- Learned: the placeholder was removed as text that did no work, and came back on request. A blank ruled line on a page without a title does not say what it is. One line that fades through languages does.
- Learned: Google Fonts serves Noto Sans per language. The Japanese family has no Hangul and no simplified-only characters, so Chinese and Korean lines need their own families. Checked line by line before shipping.
- Learned: a Model id names an author (the prefix before the slash, `nvidia/…`) only on OpenRouter. Google's ids name none, so author labels appear only where there is more than one to tell apart.
- Learned: a field that measures its own height must not allow scrolling until the text is taller than the cap. A root font size other than 16px makes line heights fractional, and a sub-pixel overflow drew a full scrollbar.
