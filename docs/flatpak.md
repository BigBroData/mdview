# Flatpak (Flathub)

mdview is packaged for Flathub as `io.github.BigBroData.mdview`. Everything lives in `flatpak/`:

- `io.github.BigBroData.mdview.yml` — the manifest flatpak-builder and the Flathub build server use;
- `mdview.metainfo.xml` — the AppStream metadata of the store page;
- `io.github.BigBroData.mdview.desktop` — the launcher of the sandboxed app;
- `cargo-sources.json` — the offline Rust dependency catalog, generated from `src-tauri/Cargo.lock`.
  The npm packages are vendored as one tarball (`mdview-node-modules.tar.gz`, git-ignored) instead of
  a generated catalog: flatpak-node-generator silently drops packages in npm ≥ 11 lockfiles (they no
  longer carry `resolved`/`integrity`), and the tarball is exactly what `bun install --frozen-lockfile`
  produces.

Why the client build runs on Node: Flathub compiles free-software apps in a sandbox without Bun,
so the client bundler was ported to esbuild and runs under plain Node (`node src/server/build.js`).
Bun stays the development runner; `bun run build` runs the same file.

## Test a build locally

The manifest's sources point at the current release (that is what Flathub builds). To test a
local change, switch the git source back to the local checkout (`type: git`,
`url: /home/archi/My-mdview/mdview`, `branch: main`) and the archive source to the local tarball
(`url: file:///home/archi/My-mdview/mdview/mdview-node-modules.tar.gz`), build, and switch them
back before committing.

One-time setup (~2 GB of runtimes from Flathub):

```bash
flatpak install --user flathub org.flatpak.Builder org.gnome.Platform//49 org.gnome.Sdk//49 \
  org.freedesktop.Sdk.Extension.node24//26.08 org.freedesktop.Sdk.Extension.rust-stable//26.08
```

(the extension branch must be one the SDK accepts — check with
`flatpak metadata --runtime org.gnome.Sdk//49 | grep -A6 Extension` if the install complains)

Then build (~20–40 minutes: cargo compiles the whole tree with LTO inside the sandbox):

```bash
flatpak run org.flatpak.Builder --user --force-clean --install-deps-from=flathub \
  --repo=/tmp/mdview-flatpak-repo build-dir flatpak/io.github.BigBroData.mdview.yml
flatpak-builder-lint manifest flatpak/io.github.BigBroData.mdview.yml
flatpak-builder-lint appstream flatpak/mdview.metainfo.xml
```

Run the built app (`build-dir/` and `.flatpak-builder/` are git-ignored):

```bash
flatpak-builder --run build-dir flatpak/io.github.BigBroData.mdview.yml mdview docs/demo.md
```

## Regenerate the dependency sources

After any change to npm dependencies (`bun.lock` / `package.json`):

```bash
rm -rf node_modules && bun install --frozen-lockfile
npm i --no-save --no-package-lock --force @esbuild/linux-arm64@0.28.2   # the second esbuild platform
tar czf mdview-node-modules.tar.gz node_modules
sha256sum mdview-node-modules.tar.gz                  # put this into the manifest's sha256
```

The tarball is git-ignored; attach it to the release (or any stable URL) and point the manifest's
archive source at the URL when publishing.

After any change to Rust dependencies (`src-tauri/Cargo.lock`):

```bash
python3 flatpak-cargo-generator.py src-tauri/Cargo.lock -o flatpak/cargo-sources.json
```

The cargo generator comes from [flatpak-builder-tools](https://github.com/flatpak/flatpak-builder-tools)
(`cargo/`); it needs Python with `tomlkit`, `aiohttp`, `requests` (`tomli` on Python < 3.11). Commit
the refreshed catalog together with the dependency change.

## To publish on Flathub

1. Point the manifest's git source at the GitHub repository and the release tag instead of the
   local checkout (the comment in the manifest marks the place), switch the node_modules archive
   source to the release-asset URL with its checksum, commit the manifest together with the
   refreshed catalogs, and push the tag. Optionally add `x-checker-data` (type: git with a
   tag pattern) so Flathub suggests updates.
2. Fork [flathub/flathub](https://github.com/flathub/flathub), clone it with `--branch=new-pr`,
   create a branch named after the app id, add `io.github.BigBroData.mdview.yml` and the metainfo
   (the build server reuses the manifest's own sources for everything else), and open a pull
   request against `new-pr`. A bot builds it for x86_64 and aarch64 and runs
   `flatpak-builder-lint`; a moderator reviews the sandbox permissions and the metadata.
3. Verify the app id: on flathub.org sign in with GitHub and pass the verification for
   `BigBroData` (a token in the GitHub organisation) — the store then shows the verified mark.
4. After approval you get write access to `flathub/io.github.BigBroData.mdview`; every next
   release = bump the manifest's git tag and the metainfo `<releases>`, push — the build server
   does the rest.

## Known limitations of the sandbox

- `tauri-plugin-single-instance` keys off the Tauri identifier (`dev.mdview.viewer`), so two
  launches inside the sandbox still open one window; across different sandbox instances the
  plugin cannot merge them.
- The sandbox grants the home folder; files outside `$HOME` are reachable only through the file
  dialog (which goes through xdg-desktop-portal in the sandbox).
