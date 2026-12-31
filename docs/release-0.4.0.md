# mdview 0.4.0

A small, fast Markdown viewer and editor for Linux. Double-click a `.md` file to read it; press `Ctrl+E` to edit it with a live
preview beside the text. The desktop app works fully offline: no background servers, no open ports, no accounts.

![mdview 0.4.0: the editor with a live preview](images/edit.png)

## Highlights

- **The version is always visible.** A quiet badge beside the name on the start screen and a line at the bottom of the
  `F1` window: you always know which mdview you are running.
- **A copy button on every code block** (``` fences and diagram sources): it shows on hover, copies the exact text and
  confirms with a short "Copied". The button is injected by the viewer itself, so a document can neither carry a button
  nor forge what it copies.
- **The contents panel grew up.** Long headings wrap instead of being cut off, and the panel's width is now draggable by
  its own divider (double click resets it, `←` `→` move it), remembered between runs.
- **The contents panel sits next to the text.** With the editor (`Ctrl+E`) and the panel (`Ctrl+Shift+O`) open together,
  the editor keeps the left edge and the panel stands beside the text it describes, instead of the editor cutting it off
  from the page.
- **Releases became one command** (after ntfy's practice, strictly local): checks, a version bump everywhere it lives,
  the changelog, the `.deb`, its SHA-256 and the git tag. Commits go through a pre-commit hook that runs the full check.

The full list of changes is in [changelog.md](changelog.md).

## Install

**Debian, Ubuntu, Linux Mint, Pop!_OS and the other `apt`-based distributions** (Ubuntu 22.04 / Debian 12 or newer):

```bash
sudo apt install ./mdview_0.4.0_amd64.deb
```

The package depends on `libwebkit2gtk-4.1-0` and `libgtk-3-0`; `apt` installs them. After that `.md` and `.mdx` files open with a
double click, or from a terminal:

```bash
mdview notes.md
```

Remove it with `sudo apt remove mdview`.

**Any other Linux:** build from source, with no package needed. Step by step instructions, including the system libraries
for Fedora, Arch and openSUSE, are in the [README](../README.md#any-linux-build-from-source).

## Download

| File | Size | SHA-256 |
| --- | --- | --- |
| `mdview_0.4.0_amd64.deb` | 4.5 MiB | `36d15639b04e04e02c450e43657a9519afcbc2d732ffe00cdc6747fb436748e7` |

Check the download with `sha256sum mdview_0.4.0_amd64.deb`.

## Known limitations

- Built and tested on Pop!_OS 22.04. Other distributions and the dependency lists for them are not tested.
- The package is for `amd64` only.
- **The double-click reset of the dividers shipped broken in this release** — the drag and the keyboard still work, the
  double click does not. It is fixed in 0.4.1; install that one.
- Editing is available in the desktop window only; the browser mode (`bun run start -- file.md`) is for reading.

## Changes since 0.3.0

Added: the version badge on the start screen and in the `F1` window, the copy button on code blocks, the draggable width
of the contents panel, wrapping of its entries, the one-command local release and the pre-commit hook. Fixed: the contents
panel is no longer cut off from the text by the editor in edit mode.
