# mdview 0.4.1

A small, fast Markdown viewer and editor for Linux. Double-click a `.md` file to read it; press `Ctrl+E` to edit it with a live
preview beside the text. The desktop app works fully offline: no background servers, no open ports, no accounts.

![mdview 0.4.1: the editor with a live preview](images/edit.png)

## Highlights

- **The double-click reset of the dividers works again.** 0.4.0 shipped it broken: the divider between the editor and
  the preview, and the divider of the contents panel, could be dragged but a double click did not return them to their
  default width. The regression is fixed, and the wiring is now pinned by tests so it cannot silently disappear again.

This is a bug-fix release: install it instead of 0.4.0. Everything else is unchanged — see the
[0.4.0 release notes](release-0.4.0.md) for what 0.4 brought.

The full list of changes is in [changelog.md](changelog.md).

## Install

**Debian, Ubuntu, Linux Mint, Pop!_OS and the other `apt`-based distributions** (Ubuntu 22.04 / Debian 12 or newer):

```bash
sudo apt install ./mdview_0.4.1_amd64.deb
```

The package depends on `libwebkit2gtk-4.1-0` and `libgtk-3-0`; `apt` installs them. After that `.md` and `.mdx` files open with a
double click, or from a terminal:

```bash
mdview notes.md
```

Remove it with `sudo apt remove mdview`. An installed 0.4.0 is upgraded in place.

**Any other Linux:** take the `.AppImage` from the table below — no installation, it just runs (FUSE required); an `.rpm`
for Fedora and openSUSE is there too. Or build from source: step by step instructions, including the system libraries,
are in the [README](../README.md#any-linux-build-from-source).

## Download

| File | Size | SHA-256 |
| --- | --- | --- |
| `mdview_0.4.1_amd64.deb` | 4.5 MiB | `38b206f5c98e9351badfd87a4d0d92ed5cf1d88b010fcfa3f44a1cc7cdfe43be` |
| `mdview_0.4.1_amd64.AppImage` | 81 MiB | `4eef5412f1aee98812e531e1b9220e70b62bcc1a69529587c7fc193287fcceee` |
| `mdview-0.4.1-1.x86_64.rpm` | 4.5 MiB | `154d665d13a8c20b43c26e74e970b4aee03ef6454c30a0cf353fdb0b6c64eceb` |

Check the download with `sha256sum <file>`. The `.AppImage` runs on any Linux with FUSE (no installation); the `.rpm`
is built here but has not been tried on a real Fedora or openSUSE system.

## Known limitations

- Built and tested on Pop!_OS 22.04. Other distributions and the dependency lists for them are not tested.
- The package is for `amd64` only.
- Editing is available in the desktop window only; the browser mode (`bun run start -- file.md`) is for reading.

## Changes since 0.4.0

Fixed: the double-click reset of the editor/preview divider and of the contents panel's divider.
