// Save a server-rendered page as one self-contained HTML file for design review.
//
//   bun run build && bunx next start -p 3111 &
//   bun run design:snapshot http://localhost:3111/design-preview /tmp/preview.html
//
// Then open the file with a preview tool, or a browser. The output inlines the
// stylesheet and the font files, so it shows the real typefaces away from the
// server. Viewport-height units are resolved against a 900px stand-in, because
// preview frames cannot follow the viewport. Use `next start`, not `next dev`:
// only the production server links a stylesheet.
const [, , url, outPath] = process.argv;
if (!url || !outPath) {
  console.error("usage: bun run design:snapshot <url> <out.html>");
  process.exit(2);
}

const base = new URL(url);
let html = await (await fetch(base)).text();

let css = "";

// Characters the page shows. Only font slices that contain one of them are
// kept: the CJK families come in about 120 slices each, and a page uses a few.
const pageText = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "");
const codepoints = new Set([...pageText].map((c) => c.codePointAt(0) ?? 0));

function inRange(cp: number, ranges: string): boolean {
  for (const raw of ranges.split(",")) {
    const r = raw.trim().replace(/^U\+/i, "");
    let lo: number;
    let hi: number;
    if (r.includes("?")) {
      lo = parseInt(r.replace(/\?/g, "0"), 16);
      hi = parseInt(r.replace(/\?/g, "F"), 16);
    } else if (r.includes("-")) {
      [lo, hi] = r.split("-").map((x) => parseInt(x, 16));
    } else {
      lo = hi = parseInt(r, 16);
    }
    if (cp >= lo && cp <= hi) return true;
  }
  return false;
}

const links = [...html.matchAll(/<link[^>]*?href="([^"]+\.css[^"]*)"[^>]*?>/g)].map((m) => m[1]);
for (const href of links) {
  const cssUrl = new URL(href, base);
  let sheet = await (await fetch(cssUrl)).text();
  const parts = sheet.split(/(@font-face\{[^}]*\})/g);
  sheet = (
    await Promise.all(
      parts.map(async (part) => {
        if (!part.startsWith("@font-face")) return part;
        const range = part.match(/unicode-range:([^;}]*)/)?.[1];
        const used = !range || [...codepoints].some((cp) => inRange(cp, range));
        if (!used) return "";
        const match = part.match(/url\(([^)]+?)\)/);
        if (!match) return part;
        // Font paths are relative to the stylesheet, not to the page.
        const fontUrl = match[1].replace(/["']/g, "");
        const response = await fetch(new URL(fontUrl, cssUrl));
        if (!response.ok) throw new Error(`font ${fontUrl}: HTTP ${response.status}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        return part.replace(match[1], () => `data:font/woff2;base64,${bytes.toString("base64")}`);
      }),
    )
  ).join("");
  css += sheet + "\n";
}

const keptFaces = (css.match(/@font-face\{/g) ?? []).length;

css = css.replace(/(\d+(?:\.\d+)?)(d|s|l)?vh/g, (_, n: string) => `${Math.round(Number(n) * 9)}px`);

// Keep inline scripts: they complete streamed Suspense boundaries. Drop external bundles.
html = html
  .replace(/<script[^>]*\ssrc=[^>]*>[\s\S]*?<\/script>/g, "")
  .replace(/<script[^>]*\ssrc=[^>]*\/>/g, "")
  .replace(/<link[^>]*?\.css[^"]*"[^>]*?>/g, "")
  .replace(/<link[^>]*?as="font"[^>]*?>/g, "")
  .replace("</head>", `<style>${css}</style></head>`);

await Bun.write(outPath, html);
console.log(`saved ${outPath} (${(html.length / 1024).toFixed(0)} KB, ${links.length} stylesheet(s), ${keptFaces} font slice(s) inlined)`);

// A module, so that the top-level await above is allowed.
export {};
