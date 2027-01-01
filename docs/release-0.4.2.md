# mdview 0.4.2

A small, fast Markdown viewer and editor for Linux. Double-click a `.md` file to read it; press `Ctrl+E` to edit it with a live
preview beside the text. The desktop app works fully offline: no background servers, no open ports, no accounts.

![mdview 0.4.2: the editor with a live preview](images/edit.png)

## Highlights

- **Flatpak package** (`io.github.BigBroData.mdview`): built from source against the GNOME 51 runtime, ready for Flathub.
  The sandbox opens the home folder and the network only for the `https://` images a document refers to.
- **AUR package** (`mdview-bin`): the released `.deb` installed byte for byte on Arch.
- **Every release now ships `.deb`, `.AppImage` and `.rpm`**, each with a `.sha256` next to it, built by one command —
  the same flow ntfy's GoReleaser uses, but strictly local until published.
- The client page is now built by an esbuild-based script that plain Node runs (the Flatpak sandbox has no Bun).
  Nothing changes for users: bun remains the development runner, and the built page is byte-for-byte equivalent.

This release changes no reading or editing behaviour — it is about packaging and distribution.

The full list of changes is in [changelog.md](changelog.md).

## Install

**Debian, Ubuntu, Linux Mint, Pop!_OS and the other `apt`-based distributions** (Ubuntu 22.04 / Debian 12 or newer):

```bash
sudo apt install ./mdview_0.4.2_amd64.deb
```

The package depends on `libwebkit2gtk-4.1-0` and `libgtk-3-0`; `apt` installs them. After that `.md` and `.mdx` files open with a
double click, or from a terminal:

```bash
mdview notes.md
```

Remove it with `sudo apt remove mdview`.

**Any other Linux:** take the `.AppImage` from the table below — no installation, it just runs (FUSE required); an `.rpm`
for Fedora and openSUSE is there too. Or build from source: step by step instructions, including the system libraries,
are in the [README](../README.md#any-linux-build-from-source).

**Arch:** `mdview-bin` in the AUR (in review/publishing — see [docs/aur.md](aur.md)).

## Download

| File | Size | SHA-256 |
| --- | --- | --- |
| `mdview_0.4.2_amd64.deb` | — | — |
| `mdview_0.4.2_amd64.AppImage` | — | — |
| `mdview-0.4.2-1.x86_64.rpm` | — | — |

Check the download with `sha256sum <file>`.

## Known limitations

- Built and tested on Pop!_OS 22.04. Other distributions and the dependency lists for them are not tested.
- The packages are for `amd64` only; the AUR package is `x86_64` only.
- Editing is available in the desktop window only; the browser mode (`bun run start -- file.md`) is for reading.
- The Flatpak build was verified locally (build, lints, a live run); the Flathub build-bot pass for `aarch64` is pending.

## Changes since 0.4.1

Added: the Flatpak manifest and metadata, the AUR `mdview-bin` package, the vendored node_modules archive for the
Flathub build. Changed: the client page is built by esbuild under plain Node (byte-equal output, Bun stays the
development runner); the release command builds `.deb`, `.AppImage` and `.rpm` with per-file checksums and can publish
the GitHub release itself (`--publish`).
