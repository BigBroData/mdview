# mdview

[![Release](https://img.shields.io/github/v/release/BigBroData/mdview)](https://github.com/BigBroData/mdview/releases)
[![Release builds](https://github.com/BigBroData/mdview/actions/workflows/release.yml/badge.svg)](https://github.com/BigBroData/mdview/actions/workflows/release.yml)
[![License](https://img.shields.io/github/license/BigBroData/mdview)](LICENSE)
![Platforms](https://img.shields.io/badge/platform-Linux%20%C2%B7%20Windows%20%C2%B7%20macOS-2ea44f)
<!-- Enable the badge after the package is published:
[![AUR version](https://img.shields.io/aur/version/mdview-tauri)](https://aur.archlinux.org/packages/mdview-tauri)
[![Flathub](https://img.shields.io/flathub/downloads/io.github.BigBroData.mdview)](https://flathub.org/apps/io.github.BigBroData.mdview)
-->

A small, fast **Markdown viewer and editor** for Linux. Double-click a `.md` file and read it; press `Ctrl+E` and edit it
with a live preview beside the text.

mdview ships as a standalone desktop app (Tauri 2, a `.deb` package for Debian and Ubuntu). It works fully offline: no
background servers, no open ports, no accounts — files are read, watched and saved locally. If you prefer your browser,
an optional CLI mode shows a read-only preview through a temporary local server. Current version: **0.4.2**.

![The editor with a live preview: Markdown source on the left, coloured code in both panes](docs/images/edit.png)

## Screenshots

| Start screen | A Mermaid diagram in the colours of the theme |
| --- | --- |
| ![Start screen with all commands and their keys](docs/images/start.png) | ![A flowchart drawn by Mermaid](docs/images/diagram.png) |

The screenshots show the demo document, [docs/demo.md](docs/demo.md): open it with `mdview docs/demo.md` to see the same page.
The demo is two files linked to each other — [docs/demo.md](docs/demo.md) and
[docs/demo-B.mdx](docs/demo-B.mdx): between them they exercise the whole feature set, including MDX,
cross-file links and anchors, images and the editor round-trip.

## Features

**Reading**

- GitHub-flavoured Markdown: tables, task lists, strikethrough, autolinks.
- Math with KaTeX: `$inline$`, `$$display$$` and ` ```math ` blocks.
- Code highlighting (highlight.js, the common languages) and a **Copy** button on every block (``` fences and diagram
  sources): it shows on hover, copies the exact text and confirms with a short "Copied".
- **Mermaid diagrams** (` ```mermaid `), drawn in the colours of the current theme. The library loads only in a document
  that has a diagram; a mistake in a diagram leaves the code and the reason instead of breaking the page.
- **Raw HTML** (`<kbd>`, `<details>`, `<img width=…>`, tables) is sanitized — no scripts, forms, frames or external
  styles can come through, no matter what the document tries.
- Images next to the document (relative paths, only from the document's folder) and `https://` images.
- `.mdx` files: Markdown as usual, `import`/`export` lines as a muted code block, JSX tags as quiet chips (components are
  not executed). A YAML front matter block is shown as a muted block.
- Links: `#anchor` scrolls to a heading (GitHub-style ids, Cyrillic included), a link to a neighbouring `.md` opens in the same
  window, `https://` and `mailto:` go to your default browser. `Alt+←` / `Alt+→` (or the mouse side buttons) go back and
  forward and return to the same place.
- Live reload: save the file in any editor and the page updates in place, keeping the scroll position.
- Search (`Ctrl+F`), a contents panel (`Ctrl+Shift+O`) and a heading ribbon at the right edge for long documents. The
  panel's width is draggable by its divider (double click resets it, `←` `→` on it move it), and long headings wrap.
- Light and dark themes follow the system. Extra themes are plain CSS files (see [Themes](#themes)).
- Column width (`Ctrl+Shift+W`) and text size (`Ctrl`+`+` / `-` / `0`), remembered between runs. The window remembers its size too.

**Editing**

- `Ctrl+E` turns the open document into a CodeMirror 6 editor with a live preview. The two panes scroll together in both
  directions. `Ctrl+S` saves; `Ctrl+E` (or **Done**) returns to reading.
- Code inside ` ``` ` fences is highlighted by language in the editor too (17 languages, each loaded only when met).
- Every tab has its own text, cursor and undo history. Changes are never lost silently: closing a tab or the window asks
  **Save / Discard / Cancel**. If the file changed on disk while you have unsaved edits, the first `Ctrl+S` only warns you
  and the second overwrites. Line endings (CRLF) and a BOM are kept.
- New file (`Ctrl+N`) and **Save as** (`Ctrl+Shift+S`). While reading, `Ctrl+Shift+S` saves a byte-for-byte copy of the file,
  which is also a way to copy a read-only file.
- The divider between the editor and the preview can be dragged (double click resets it, `←` `→` on it move it by 2 %).
  `Ctrl+Shift+E` hides the preview and leaves the editor alone.
- Shortcuts work on non-Latin keyboard layouts (they follow the physical key).

**Tabs and files**

- One window per user: `mdview other.md` while a window is open adds a tab to it. Drag and drop, `Ctrl+O` and selecting several files
  in the file manager do the same. `Ctrl+click` (or middle click) on a link opens it in a new tab.
- `Ctrl+W` closes a tab (closing the last one leaves the start screen); `Ctrl+Q` quits and asks about unsaved changes.
- `F1` (or `?`) shows every command with its keys over the document. The start screen shows the same list, and both carry
  the running version, so you always know which mdview you are looking at.

## Install

### Debian, Ubuntu and derivatives: the `.deb` package

This covers Debian, Ubuntu, Linux Mint, Pop!_OS, elementary OS and the other distributions that use `apt`. You need
`libwebkit2gtk-4.1-0` and `libgtk-3-0`, which come with Ubuntu 22.04 or newer and Debian 12 or newer and are installed
automatically.

Download `mdview_0.4.2_amd64.deb` from the Releases page, then:

```bash
sudo apt install ./mdview_0.4.2_amd64.deb
```

```bash
mdview docs/demo.md
```

After installing, `.md` and `.mdx` files open with a double click (mdview registers `text/markdown` and `text/mdx`). If your file
manager offers another program, pick mdview once under **Open with**. To remove it: `sudo apt remove mdview`.

### Any other Linux: the AppImage, no build and no install

From the [Releases page](https://github.com/BigBroData/mdview/releases) download the `.AppImage` of the latest release, make it
executable and run it:

```bash
chmod +x mdview_*.AppImage && ./mdview_*.AppImage
```

An AppImage needs FUSE to run; most desktop distributions ship it, on a minimal one install `libfuse2` (Ubuntu 24.04+ and
newer Debian: `libfuse2t64`). An `.rpm` for Fedora and
openSUSE is attached to the releases too; it is built here but has not been tried on those systems.

### Windows and macOS: installers built by CI

From the [Releases page](https://github.com/BigBroData/mdview/releases) download `mdview_*_x64-setup.exe`
(Windows, NSIS installer) or `mdview_*_aarch64.dmg` (Apple-silicon Mac). Both are built automatically from
every `v*` tag by the [release workflow](https://github.com/BigBroData/mdview/actions/workflows/release.yml)
and carry a `.sha256` next to them on the release. They are not code-signed: SmartScreen (Windows) and
Gatekeeper (macOS) ask for a confirmation once — that is expected. These two platforms are built only in CI and
have had far less real-world use than Linux; what breaks there, please report.

### Any Linux: build from source

You do not need a package to use mdview: build it yourself and run the binary. Three things are needed.

**1. Bun 1.3 or newer** ([bun.sh](https://bun.sh)) and **Rust** (stable, via [rustup](https://rustup.rs)):

```bash
curl -fsSL https://bun.sh/install | bash
```

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```

Open a new terminal afterwards (or run `source ~/.cargo/env`).

**2. The system libraries of Tauri 2** (WebKitGTK 4.1 and a C toolchain):

```bash
# Debian, Ubuntu and derivatives
sudo apt update && sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

```bash
# Fedora
sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel libxdo-devel && sudo dnf group install "c-development"
```

```bash
# Arch and derivatives
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl appmenu-gtk-module libappindicator-gtk3 librsvg xdotool
```

```bash
# openSUSE
sudo zypper in webkit2gtk3-devel libopenssl-devel curl wget file libappindicator3-1 librsvg-devel && sudo zypper in -t pattern devel_basis
```

These lists come from the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/#linux). mdview is built and tested on
Pop!_OS 22.04 (X11); the other lists were not tried here. If a package name has changed in your release, the Tauri page is
the place to look.

**3. Build and install for your user** (no `sudo`, no package):

```bash
git clone https://github.com/BigBroData/mdview.git mdview && cd mdview
bun install
bun run desktop:build -- --no-bundle
```

The binary is `src-tauri/target/release/mdview`; the page is built into it, so it runs on its own. Put it where your
launcher can find it:

```bash
install -Dm755 src-tauri/target/release/mdview ~/.local/bin/mdview
install -Dm644 src-tauri/icons/128x128.png ~/.local/share/icons/hicolor/128x128/apps/mdview.png
install -Dm644 src-tauri/mime/mdview.xml ~/.local/share/mime/packages/mdview.xml
```

```bash
cat > ~/.local/share/applications/mdview.desktop <<EOF
[Desktop Entry]
Type=Application
Name=mdview
Comment=Lightweight Markdown viewer
Exec=$HOME/.local/bin/mdview %F
Icon=mdview
Terminal=false
Categories=Utility;
StartupWMClass=mdview
MimeType=text/markdown;text/mdx;
EOF
update-mime-database ~/.local/share/mime
update-desktop-database ~/.local/share/applications
```

mdview now appears in the application menu and in **Open with** for Markdown files. (`~/.local/bin` must be on your `PATH` to
type `mdview` in a terminal.) To build your own `.deb` instead, run `bun run desktop:build`; it appears in
`src-tauri/target/release/bundle/deb/`.

### Optional: a read-only preview in the browser (no Rust)

Sometimes you want a quick look without compiling the desktop app — on another machine, over SSH, or while working on
mdview itself. A small Bun server shows the file in your regular browser (reading only: editing needs the desktop window):

```bash
bun install
bun run start -- path/to/file.md --open
```

The command starts a temporary local server, prints an address such as `http://127.0.0.1:3737/` and opens it in your
default browser. `Ctrl+C` in the terminal shuts the server down completely — nothing stays running.

| Option     | Meaning                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------- |
| `--port N` | port (default 3737; `0` picks any free one)                                                   |
| `--open`   | open the page in the default browser (`xdg-open`)                                             |
| `--dev`    | rebuild the page code on every request (for working on mdview itself; styles refresh on reload) |

The server listens on `127.0.0.1` only, so it is never reachable from other machines, and it exists only while the
command runs.

## Keyboard shortcuts

Press `F1` in the app to see them any time.

| Keys | Action |
| --- | --- |
| `F1` or `?` | all shortcuts |
| `Ctrl+O` | open a file (in a new tab) |
| `Ctrl+N` | new file |
| `Ctrl+E` | edit / read |
| `Ctrl+S` | save (in the editor) |
| `Ctrl+Shift+S` | save as (while reading: save a copy) |
| `Ctrl+Shift+E` | hide or show the preview |
| `Ctrl+W` / `Ctrl+Q` | close the tab / quit |
| `Ctrl+Tab`, `Ctrl+Shift+Tab` | next and previous tab (also `Ctrl+PgDn` / `Ctrl+PgUp`) |
| `Ctrl+1`…`8`, `Ctrl+9` | tab by number, last tab |
| `Alt+←` / `Alt+→` | back and forward |
| `Ctrl+F`, `F3` / `Shift+F3` | find, next and previous match |
| `Ctrl+Shift+O` | contents panel |
| `Ctrl+Shift+T` | switch theme |
| `Ctrl+Shift+W` | column width |
| `Ctrl`+`+`, `Ctrl`+`-`, `Ctrl+0` | text size |

## Themes

Besides the built-in light and dark looks there are `sepia`, `dusk` and `contrast`. `Ctrl+Shift+T` opens the list: the arrow
keys preview a theme at once, `Enter` keeps it and `Esc` cancels. A theme is a CSS file that overrides a few variables, so you
can add your own as `~/.config/mdview/themes/<name>.css`. The format and the full list of variables are in
[docs/themes.md](docs/themes.md).

## Network access

- **The desktop app runs offline.** No open ports and no background server: reading, watching for changes and saving are
  done by the Rust shell directly, over Tauri's local IPC.
- **A server exists only in the browser preview** — and only while you run `bun run start` yourself. It binds to
  `127.0.0.1` (loopback) and dies with `Ctrl+C`.
- **The only outside requests in the desktop window are `https://` images** that the document itself refers to, loaded
  the way GitHub does. `http://` images are not loaded there (the window's content security policy blocks them),
  KaTeX fonts and all scripts are bundled, and mdview makes no requests of its own — no telemetry, nothing.

## Troubleshooting

- `mdview: file not found`: the path is wrong; it is taken from the current folder.
- `mdview: port 3737 is busy` (browser preview): another instance runs; use `--port 0`.
- The page says "Connection to viewer lost" (browser preview): the server stopped; start it again and reload the page.
- An image is missing: it lies outside the document's folder (for example `../img.png`); mdview refuses such paths on purpose.
- The build stops with `cargo metadata … No such file or directory`: Rust is not on your `PATH`; open a new terminal or run `source ~/.cargo/env`.
- The build cannot find `webkit2gtk-4.1`: install the system libraries from step 2 above. The older 4.0 series is not enough.

## For developers

```
src/render/   Markdown to HTML: a pure function shared by the browser and the tests
src/server/   command line, HTTP server, file watching, client build
src/client/   the page: styles and browser code; platform/ is the "browser or Tauri" layer
src-tauri/    the Tauri 2 shell (Rust), package config, .desktop template
tests/        bun test; tests/fixtures holds sample documents
scripts/      release.ts: one local release command (version, changelog, .deb, tag)
.github/      release workflow: the same bundles, built per OS in CI on every tag
flatpak/      the Flathub manifest and metadata (io.github.BigBroData.mdview)
packaging/    packaging/arch: the AUR mdview-tauri PKGBUILD
docs/         decisions.md (why it is like this), backlog.md (what is postponed),
              flatpak.md, aur.md, ci.md, changelog.md, themes.md, demo.md, images/
```

```bash
bun run check      # types + linter + tests (all must pass)
bun test           # tests only
bun run build      # the static client into dist/
bun run desktop:dev   # a development window with a live-rebuilt client
cd src-tauri && cargo test   # tests of the Rust shell
```

Every commit goes through the pre-commit hook, which runs the same `bun run check`. Git does not version hooks, so
after cloning restore it once:

```bash
printf '#!/bin/sh\ncd "$(git rev-parse --show-toplevel)" || exit 1\nexec bun run check\n' \
  > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```

A release is one command, after ntfy's practice: it re-runs the checks, bumps the version everywhere it lives
(`package.json`, `tauri.conf.json`, `Cargo.toml`, this README), turns the hand-written "(unreleased)" changelog section
into the release one (or generates it from the commit subjects), builds the `.deb`, the `.AppImage` and the `.rpm`,
writes a SHA-256 next to each and sets the `vX.Y.Z` tag. By default nothing leaves the machine; with `--publish` it also
pushes the tag and creates the GitHub release with every package attached (needs `gh` logged in and the release notes
at `docs/release-X.Y.Z.md`):

```bash
bun run scripts/release.ts X.Y.Z --theme "…"             # local release
bun run scripts/release.ts X.Y.Z --theme "…" --publish   # + the GitHub release
bun run scripts/release.ts X.Y.Z --dry-run               # rehearsal: no writes, no build
```

## Why

I tried quite a few Markdown viewers and editors over time, and none of them felt quite right. For the most part, I ended
up using gedit as a universal tool for both reading and quick edits. Still, I always wanted a dedicated app to read Markdown
cleanly and fast — and built-in editing became the next natural requirement, simply because I didn't want to jump into
another program just to fix a few lines.

I realized I had the experience to build the exact tool I was missing in a short amount of time. Figuring that other Linux
users probably run into the same annoyance, I decided to keep the project open-source and share it. I have relied on
open-source operating systems and software for years, so being able to contribute something genuinely useful back to the
community is something I take pride in.

## License

MIT, © 2026 BigBroData. The full text is in [LICENSE](LICENSE): you may use, change, distribute and include the program in your own
projects as long as you keep the copyright notice and the licence text. There is no warranty ("as is"). The libraries mdview
uses (CodeMirror, markdown-it, KaTeX, highlight.js, DOMPurify, Mermaid, Tauri and others) have their own licences, compatible
with MIT, listed in `package.json` and `src-tauri/Cargo.toml`.

## Contributing

Help is welcome: bug reports, ideas, fixes and new features. What is planned and what was left out on purpose is in
[docs/backlog.md](docs/backlog.md); why things are built the way they are is in [docs/decisions.md](docs/decisions.md). Please
read both before a large change.

**Getting started**

```bash
bun install
bun run start -- README.md --dev   # live view in the browser, the client rebuilds on every request
bun run check                      # types + linter + tests: must be clean before you send a change
```

The desktop window needs Rust and the Tauri system libraries (see [Install](#install)); `cargo test` in `src-tauri/` runs the
shell's tests.

**The rules that keep the project tidy**

1. **Small commits with English messages.** One commit, one idea; "what and why" in the first line.
2. **Tests for new logic.** Pure functions are tested in `tests/` (`bun test`). Window behaviour is best tried by hand (or in a
   nested X server), and what was checked is noted in `docs/decisions.md`.
3. **A new key goes in the list.** Add the command to `commandGroups` (`src/client/start-screen.ts`) in the same commit as its
   handler: the list is shown on the start screen and by `F1`, and a test watches it.
4. **Lightness is a product requirement.** Do not add a dependency for a small thing; heavy parts load lazily (like diagrams and
   highlighting languages). Package size and first paint matter more than "just in case" features.
5. **Safety is not loosened.** Raw HTML goes through `src/render/sanitize.ts`, the window's content security policy
   (`src-tauri/tauri.conf.json`) is not widened without a strong reason, and writing to disk goes only through the checks in
   `save.rs`.
6. **Biome owns the style** (`bun x biome check --write src tests`). Run it before committing; the formatter's output is the
   style, and it is not discussed by hand.
7. **Documentation is in English** (README, `docs/`, code comments and commit messages).

**How to propose a change.** Open an issue or a pull request in the project's repository, or write to BigBroData:
**sheyhali34@gmail.com**. Describe the problem or the idea, attach the output of `bun run check` if you can, and, if the change is
ready, the patch itself (`git format-patch`) or a link to a branch. By sending a change you agree that it is distributed under the
same MIT licence.
