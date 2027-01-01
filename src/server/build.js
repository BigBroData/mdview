import { cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildClient, KATEX_DIST, readIndexHtml } from "./client-bundle.js";

/** Writes a static copy of the client to dist/ — the input for the Tauri stage. */
const out = join(import.meta.dirname, "..", "..", "dist");
await mkdir(join(out, "vendor", "katex"), { recursive: true });
const bundle = await buildClient(true);
await writeFile(join(out, "client.js"), bundle.js);
await writeFile(join(out, "client.css"), bundle.css);
for (const [name, code] of bundle.chunks) await writeFile(join(out, name), code);
await writeFile(join(out, "index.html"), (await readIndexHtml()).replaceAll("{{title}}", "mdview"));
await cp(join(KATEX_DIST, "katex.min.css"), join(out, "vendor", "katex", "katex.min.css"));
await cp(join(KATEX_DIST, "fonts"), join(out, "vendor", "katex", "fonts"), { recursive: true });
const size = (s) => `${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`;
const chunkBytes = [...bundle.chunks.values()].reduce(
  (sum, code) => sum + Buffer.byteLength(code),
  0,
);
console.log(
  `dist/client.js ${size(bundle.js)}, dist/client.css ${size(bundle.css)}, ${bundle.chunks.size} lazy chunks ${(chunkBytes / 1024).toFixed(0)} KB -> ${out}`,
);
