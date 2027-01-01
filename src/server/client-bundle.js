import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { build } from "esbuild";

/**
 * Bundles the browser client (TypeScript + vendor libraries) with esbuild.
 * Written for plain Node so a Flatpak manifest can run it; Bun runs the same file for the dev
 * server, which keeps the bundle in memory, and for `bun run build`, which writes it to dist/.
 */

/** @type {string} */
const CLIENT_DIR = join(import.meta.dirname, "..", "client");

/**
 * katex ships its stylesheet as a package subpath; resolve it the Node way, and fall back to
 * walking into node_modules for packages whose exports map hides it.
 * @returns {string}
 */
function katexDist() {
  const require = createRequire(import.meta.filename);
  try {
    return dirname(require.resolve("katex/dist/katex.min.css"));
  } catch {
    // resolve("katex") gives katex/dist/katex.js; two levels up is the package root.
    return join(dirname(dirname(require.resolve("katex"))), "dist");
  }
}

export const KATEX_DIST = katexDist();

/**
 * @param {boolean} [minify]
 * @returns {Promise<{ js: string; css: string; chunks: Map<string, string> }>}
 */
export async function buildClient(minify = true) {
  let result;
  try {
    result = await build({
      entryPoints: [join(CLIENT_DIR, "main.ts")],
      entryNames: "client",
      chunkNames: "chunk-[hash]",
      outdir: join(import.meta.dirname, "..", "..", "dist"),
      bundle: true,
      splitting: true,
      format: "esm",
      minify,
      sourcemap: false,
      write: false,
      logLevel: "silent",
    });
  } catch (error) {
    const messages = (error?.errors ?? []).map((e) => e.text).join("\n");
    throw new Error(`Client bundle failed:\n${messages || String(error)}`);
  }
  const entry = result.outputFiles.find((file) => basename(file.path) === "client.js");
  if (!entry) throw new Error("Client bundle produced no entry point");

  // Lazy `import()` parts become files of their own, so a page that never needs a
  // diagram or a code language never loads them.
  const chunks = new Map();
  for (const file of result.outputFiles) {
    // Only the entry and the chunks are kept. Nothing imports CSS from the TypeScript today,
    // so esbuild emits nothing else; if that ever changes, this filter must grow with it.
    if (basename(file.path).startsWith("chunk-")) chunks.set(basename(file.path), file.text);
  }
  // The one stylesheet travels as text, exactly like it always did.
  const css = await readFile(join(CLIENT_DIR, "styles", "app.css"), "utf8");
  return { js: entry.text, css, chunks };
}

/** @returns {Promise<string>} */
export async function readIndexHtml() {
  return readFile(join(CLIENT_DIR, "index.html"), "utf8");
}
