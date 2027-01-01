#!/usr/bin/env bun
/**
 * One command = one release, after ntfy's GoReleaser practice: the checks, one version bump in
 * every place that carries it (three configs and the README), the changelog, the packages
 * (.deb, .AppImage, .rpm), their checksums and a local tag.
 *
 *   bun run scripts/release.ts 0.4.0                    # release for real, nothing leaves the machine
 *   bun run scripts/release.ts 0.4.0 --theme "..."      # the changelog heading's theme
 *   bun run scripts/release.ts 0.4.0 --publish          # + push the tag and publish the GitHub release
 *   bun run scripts/release.ts 0.4.0 --dry-run          # rehearsal: checks and the plan, no writes
 *
 * Without --publish nothing leaves the machine: the tag and the packages stay local. With
 * --publish the tag is pushed and a GitHub release is created with every package and its
 * checksum attached; it needs `gh` (github.com/cli) logged in and a hand-written release notes
 * file at docs/release-X.Y.Z.md (see release-0.3.0.md for the style).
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
/** Every package the release ships, in tauri's `--bundles` spelling. */
const BUNDLES = ["deb", "appimage", "rpm"] as const;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const publish = args.includes("--publish");
const themeIndex = args.indexOf("--theme");
const themeArg = themeIndex >= 0 ? args[themeIndex + 1] : undefined;
const versionArg = args.find((arg) => VERSION_RE.test(arg));

if (!versionArg) {
  console.error('usage: bun run scripts/release.ts X.Y.Z [--theme "..."] [--publish] [--dry-run]');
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

/** Where tauri puts each bundle; rpm names its parts differently from deb and appimage. */
function bundlePaths(version: string): Record<"deb" | "appimage" | "rpm", string> {
  return {
    deb: `src-tauri/target/release/bundle/deb/mdview_${version}_amd64.deb`,
    appimage: `src-tauri/target/release/bundle/appimage/mdview_${version}_amd64.AppImage`,
    rpm: `src-tauri/target/release/bundle/rpm/mdview-${version}-1.x86_64.rpm`,
  };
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

  const notesFile = `docs/release-${version}.md`;
  if (publish) {
    if (!(await Bun.file(notesFile).exists())) {
      fail(
        `--publish needs the release notes at ${notesFile} (see docs/release-0.3.0.md for the style)`,
      );
    }
    if ((await $`gh auth status`.quiet().nothrow()).exitCode !== 0) {
      fail("gh is not logged in: install it (github.com/cli) and run `gh auth login` first");
    }
  }

  const current = await currentVersion();
  if (current === version) fail(`the version is already ${version}`);
  console.log(
    `release: ${current} → ${version}${dryRun ? " (dry run)" : ""}${publish ? ", will publish" : ""}`,
  );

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

  console.log(`release: bun run desktop:build -- --bundles ${BUNDLES.join(" ")} (a few minutes)`);
  // linuxdeploy (tauri's AppImage tool) is itself an AppImage and wants FUSE; the extract-and-run
  // mode works everywhere, mounted or not. Set before the build; the shell inherits it.
  process.env.APPIMAGE_EXTRACT_AND_RUN = "1";
  if ((await $`bun run desktop:build -- --bundles ${BUNDLES}`.nothrow()).exitCode !== 0) {
    fail("the build failed — the bump is in the working tree; `git restore .` discards it");
  }

  // A checksum next to every package, like ntfy's checksums.txt, one file per artifact.
  const bundles = bundlePaths(version);
  const artifacts: string[] = [];
  for (const [kind, path] of Object.entries(bundles)) {
    if (!(await Bun.file(path).exists())) fail(`the ${kind} bundle did not appear: ${path}`);
    const hasher = new Bun.CryptoHasher("sha256");
    hasher.update(await Bun.file(path).bytes());
    const sum = hasher.digest("hex");
    await Bun.write(`${path}.sha256`, `${sum}  ${path.split("/").at(-1)}\n`);
    artifacts.push(path, `${path}.sha256`);
  }

  // The build refreshed Cargo.lock along the way; version files, README, changelog and lock go together.
  await $`git add ${VERSION_FILES} README.md src-tauri/Cargo.lock ${CHANGELOG}`;
  if ((await $`git commit -m ${`Release: v${version}`}`.nothrow()).exitCode !== 0) {
    fail("the release commit failed — the files are staged; fix the reason and commit again");
  }
  await $`git tag -a v${version} -m ${`mdview ${version}`}`;

  for (const path of artifacts) console.log(`release: ${path}`);

  if (!publish) {
    console.log(`release: done — tag v${version} on the release commit, nothing pushed.`);
    console.log(`release: install with  sudo dpkg -i ${bundles.deb}`);
    return;
  }

  console.log("release: publishing — pushing the tag and creating the GitHub release");
  if ((await $`git push origin ${`v${version}`}`.nothrow()).exitCode !== 0) {
    fail(
      "pushing the tag failed — fix the reason and run `git push` + `gh release create` by hand",
    );
  }
  const files = [...artifacts];
  if (
    (
      await $`gh release create ${`v${version}`} --title ${`mdview ${version}`} --verify-tag --notes-file ${notesFile} ${files}`.nothrow()
    ).exitCode !== 0
  ) {
    fail(
      "the GitHub release failed — the tag is on the remote; finish with `gh release create` + `gh release upload`",
    );
  }
  // The release exists at this point; a failed URL lookup must not look like a failed publish.
  const view = await $`gh release view ${`v${version}`} --json url --jq .url`.quiet().nothrow();
  const url =
    view.exitCode === 0
      ? view.text().trim()
      : `https://github.com/BigBroData/mdview/releases/tag/v${version}`;
  console.log(`release: published ${url}`);
}

await main();
