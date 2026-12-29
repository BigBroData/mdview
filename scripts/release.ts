#!/usr/bin/env bun
/**
 * One command = one release, after ntfy's GoReleaser practice, but strictly local: the checks,
 * one version bump in every place that carries it (three configs and the README), the changelog,
 * the .deb, its checksum and a local tag.
 *
 *   bun run scripts/release.ts 0.4.0                    # release for real
 *   bun run scripts/release.ts 0.4.0 --theme "..."      # the changelog heading's theme
 *   bun run scripts/release.ts 0.4.0 --dry-run          # rehearsal: checks and the plan, no writes
 *
 * Nothing leaves the machine: the tag and the package stay local; pushing is a separate,
 * explicit decision of the owner. Installing: sudo dpkg -i <the printed .deb path>.
 */
import { $ } from "bun";

const VERSION_RE = /^\d+\.\d+\.\d+$/;
/** Commit prefixes that never make the changelog (ntfy filters docs:/test: the same way). */
const SKIP = /^(docs?|readme|test|chore|release|v\d+)\b/i;
/** What the version bump touches; all three must agree before and after. */
const VERSION_FILES = [
  "package.json",
  "src-tauri/tauri.conf.json",
  "src-tauri/Cargo.toml",
] as const;
const CHANGELOG = "docs/changelog.md";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const themeIndex = args.indexOf("--theme");
const themeArg = themeIndex >= 0 ? args[themeIndex + 1] : undefined;
const versionArg = args.find((arg) => VERSION_RE.test(arg));

if (!versionArg) {
  console.error('usage: bun run scripts/release.ts X.Y.Z [--theme "..."] [--dry-run]');
  process.exit(1);
}
const version: string = versionArg;
// An empty --theme would silently drop the ": theme" part of the heading.
const theme = themeIndex >= 0 && themeArg && themeArg.trim() !== "" ? themeArg : undefined;
if (themeIndex >= 0 && theme === undefined) fail("the --theme flag needs a value");

function fail(message: string): never {
  console.error(`release: ${message}`);
  process.exit(1);
}

const read = (path: string) => Bun.file(path).text();

/** The version the repository carries now; all three files must agree on it. */
async function currentVersion(): Promise<string> {
  const pkg = JSON.parse(await read("package.json")) as { version?: string };
  if (!pkg.version) fail("package.json carries no version");
  const version = pkg.version;
  for (const path of ["src-tauri/tauri.conf.json", "src-tauri/Cargo.toml"] as const) {
    const text = await read(path);
    const found = path.endsWith(".json") ? `"version": "${version}"` : `version = "${version}"`;
    if (!text.includes(found)) fail(`${path} does not carry ${version}`);
  }
  return version;
}

/** One version line of one file, rewritten. Fails loudly if the line is not there exactly once. */
function bumpVersion(text: string, from: string, path: string): string {
  const line = path.endsWith(".json") ? `"version": "${from}"` : `version = "${from}"`;
  if (text.split(line).length !== 2) fail(`${path}: expected exactly one "${line}"`);
  return text.replace(line, line.replace(from, version));
}

async function main(): Promise<void> {
  // The script may be started from anywhere; every path below is relative to the repo root.
  process.chdir((await $`git rev-parse --show-toplevel`.quiet().text()).trim());
  const branch = (await $`git branch --show-current`.quiet().text()).trim();
  if (branch !== "main") fail(`switch to main first (now on ${branch})`);
  const status = (await $`git status --porcelain`.quiet().text()).trim();
  if (status) fail(`the working tree must be clean:\n${status}`);
  const tags = (await $`git tag`.quiet().text()).split("\n");
  if (tags.includes(`v${version}`)) fail(`tag v${version} already exists`);

  const current = await currentVersion();
  if (current === version) fail(`the version is already ${version}`);
  console.log(`release: ${current} → ${version}${dryRun ? " (dry run)" : ""}`);

  console.log("release: bun run check (types, linter, tests)");
  if ((await $`bun run check`.nothrow()).exitCode !== 0) fail("bun run check failed");
  console.log("release: cargo test");
  if ((await $`cargo test`.cwd("src-tauri").nothrow()).exitCode !== 0) fail("cargo test failed");

  // The heading follows the changelog's own convention; the theme is a human word, so it is
  // an argument. An "(unreleased)" section means its entries were written by hand along the way.
  const changelog = await read(CHANGELOG);
  const unreleased = `## ${version} — (unreleased)`;
  const previousIssue = changelog.match(/^## \d+\.\d+\.\d+ — version (\d+)/m)?.[1];
  const issue = previousIssue ? ` — version ${Number(previousIssue) + 1}` : "";
  const date = new Date().toLocaleDateString("sv-SE"); // the local date, not UTC's
  const heading = `## ${version}${issue} (${date})${theme ? `: ${theme}` : ""}`;

  let newChangelog: string;
  if (changelog.includes(unreleased)) {
    console.log(`release: changelog: "${unreleased}" → "${heading}"`);
    newChangelog = changelog.replace(unreleased, () => heading); // by function: the theme may hold $ patterns
  } else {
    // No curated section: generate one from the commit subjects (ntfy's changelog practice).
    const subjects = (await $`git log v${current}..HEAD --format=%s`.quiet().text())
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "" && !SKIP.test(line))
      .map((line) => `- ${line}`);
    if (subjects.length === 0) fail("nothing to put in the changelog");
    console.log(`release: changelog: a new section with ${subjects.length} entries`);
    newChangelog = changelog.replace(
      "# Changelog\n",
      `# Changelog\n\n${heading}\n${subjects.join("\n")}\n`,
    );
  }

  if (dryRun) {
    console.log("release: dry run stops here — nothing was written, nothing was built.");
    return;
  }

  for (const path of VERSION_FILES)
    await Bun.write(path, bumpVersion(await read(path), current, path));
  // The README carries the version twice: the "Current version" line and the .deb file names.
  const readme = await read("README.md");
  const bumped = readme
    .replace(`**${current}**`, `**${version}**`)
    .replaceAll(`mdview_${current}_amd64.deb`, `mdview_${version}_amd64.deb`);
  if (bumped === readme) fail("README.md: expected the version line or a .deb name to bump");
  await Bun.write("README.md", bumped);
  await Bun.write(CHANGELOG, newChangelog);

  console.log("release: bun run desktop:build (the .deb, a few minutes)");
  if ((await $`bun run desktop:build`.nothrow()).exitCode !== 0) {
    fail("the build failed — the bump is in the working tree; `git restore .` discards it");
  }
  const deb = `src-tauri/target/release/bundle/deb/mdview_${version}_amd64.deb`;
  if (!(await Bun.file(deb).exists())) fail(`the package did not appear: ${deb}`);

  // The build refreshed Cargo.lock along the way; version files, README, changelog and lock go together.
  await $`git add ${VERSION_FILES} README.md src-tauri/Cargo.lock ${CHANGELOG}`;
  if ((await $`git commit -m ${`Release: v${version}`}`.nothrow()).exitCode !== 0) {
    fail("the release commit failed — the files are staged; fix the reason and commit again");
  }
  await $`git tag -a v${version} -m ${`mdview ${version}`}`;

  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(await Bun.file(deb).bytes());
  const sum = hasher.digest("hex");
  await Bun.write(`${deb}.sha256`, `${sum}  mdview_${version}_amd64.deb\n`);

  console.log(`release: done — tag v${version} on the release commit, nothing pushed.`);
  console.log(`release: ${deb}`);
  console.log(`release: ${deb}.sha256 (${sum})`);
  console.log(`release: install with  sudo dpkg -i ${deb}`);
}

await main();
