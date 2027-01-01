# Release CI

Every `v*` tag pushed to GitHub triggers [.github/workflows/release.yml](../.github/workflows/release.yml):
the client page is built with esbuild, Rust unit tests run once (on Linux), and the desktop bundles
are built on three runners in parallel — the same `tauri build --bundles …` the release script runs
locally, just per platform:

| Runner | Bundles |
| --- | --- |
| `ubuntu-22.04` | `mdview_VERSION_amd64.deb`, `.AppImage`, `-1.x86_64.rpm` |
| `windows-latest` | `mdview_VERSION_x64-setup.exe` (NSIS), `.msi` (WiX) |
| `macos-latest` | `mdview_VERSION_aarch64.dmg` |

Every bundle gets a `.sha256` next to it, computed in CI.

## When is what attached where

- **Tag pushed without a release** (plain `git push origin v0.5.0`): CI creates the release
  (`--generate-notes`) with everything it built.
- **Release published locally first** (`bun run scripts/release.ts X.Y.Z --publish`, the normal
  flow — it writes the release notes and attaches the locally built Linux packages): CI adds only
  the assets the release does not have yet. Existing assets are never overwritten, so the SHA-256
  values in the release notes stay true. The Windows/macOS bundles are CI-only; the Linux CI build
  is the verification that the release builds from a clean checkout.
- **A manual run** (Actions tab → Release → Run workflow): produces run artifacts only — this is
  how a change is tested without cutting a release.

## What CI does not do

- No code signing: Windows installers and the macOS dmg are unsigned (no certificates in the
  project), so SmartScreen and Gatekeeper will warn — expected.
- No Intel (x86_64) macOS target — Apple silicon only, for now.
- No automatic version bump: the version in `tauri.conf.json`, `package.json` and
  `Cargo.toml`/`Cargo.lock` is still bumped by `scripts/release.ts`.

## Windows/macOS notes (first CI builds)

- The themes folder is read from `$HOME/.config/mdview` (Linux/macOS layout); on Windows the
  theme picker is empty — custom themes under Windows need their own path (open work item).
- Single-instance handoff (`tauri-plugin-single-instance`) is tested on Linux; on Windows and
  macOS it works, but the argv delivery on double-click-open deserves a smoke test.
- `WEBKIT_FORCE_SHM`/`WEBKIT_DISABLE_DMABUF_RENDERER` are Linux-only concerns (NVIDIA/GBM);
  Windows (WebView2) and macOS (WKWebView) are unaffected.
