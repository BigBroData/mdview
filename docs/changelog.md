# Changelog

## 0.4.2 — version 6 (2027-01-01): the Flatpak and AUR packages
- Packaging: flatpak review findings
- Packaging: AppStream developer element in the metainfo
- Packaging: the Flatpak icon is the 512 px png
- Packaging: Flathub manifest and metadata for io.github.BigBroData.mdview
- Packaging: AUR mdview-bin builds from the released deb
- Build: port the client bundler from Bun to esbuild

## 0.4.1 — version 5 (2026-12-29): the double click reset of the dividers
- Split: restore the double click reset of the dividers

## 0.4.0 — version 4 (2026-12-29): contents panel polish, the copy button and releases
- Added: the running version on the start screen (a badge beside the name) and in the shortcuts window (F1). Each host
  reports its own truth: the desktop app takes it from `tauri.conf.json`, the browser stage from `package.json`.
- Fixed: with the contents panel (Ctrl+Shift+O) and the editor (Ctrl+E) open together, the editor no longer stands in the
  middle; the editor keeps the left edge and the contents panel moves next to the text it describes (to the right of it).
- Changed: contents panel entries wrap instead of being cut off with an ellipsis; the "cut off" tooltip is gone with them.
- Added: the contents panel's width can be dragged by its own divider (double click resets it, `←` `→` move it by 16 px),
  remembered between runs like the editor/preview divider it shares its mechanics with.
- Added: a copy button on every code block (including mermaid and other fenced sources). It shows on hover, copies the
  exact text (async clipboard API with a legacy fallback) and confirms with a short "Copied" state and a status-bar
  note. The button is injected by the viewer after sanitizing, and the attributes it reads (`data-source`,
  `data-state`) are forbidden in documents, so a page can neither carry a button nor forge what it copies.
- Added: a release is one local command (`scripts/release.ts`): checks, a version bump everywhere it lives (three
  configs and the README), the changelog, the `.deb`, its SHA-256 and the git tag — after ntfy's release practice,
  publishing nothing. Commits go through a pre-commit hook that runs `bun run check`.

## 0.3.0 — version 3 (2026-11-03): editor polish, HTML and diagrams
- Added: new file (Ctrl+N), "Save as" (Ctrl+Shift+S), saving a copy of a file while reading, a draggable divider between the editor and
  the preview, an editor-only mode (Ctrl+Shift+E), highlighting of the line with the cursor, a tidier search bar.
- Added: two-way scrolling sync between the editor and the preview.
- Added: per-language code highlighting inside fences in the editor (17 languages, loaded on demand).
- Added: raw HTML in documents via DOMPurify with strict restrictions; Mermaid diagrams (` ```mermaid `) in theme colors.
- Added: the window remembers its size and whether it is maximized.
- Added: MIT license (© BigBroData): a `LICENSE` file, a "by BigBroData (MIT)" line on the start screen, the license text in the package (`/usr/share/doc/mdview/copyright`), "License" and "Contributing" sections in the README.
- Changed: the start screen became a "sheet" with a gradient from the demo picture (blue → lilac) and a folded top-right corner; the app icon sits to the left of the name.
- Changed: Ctrl+W on the last tab no longer closes the app (the start screen remains); quit with Ctrl+Q (it asks about unsaved changes).
- Added: F1 (or `?`) shows a window with all hotkeys over the document.
- Changed: the client build is split into chunks: heavy parts (diagrams, languages) are loaded only when needed.
- Installer: `mdview_0.3.0_amd64.deb`.
- Docs: all documentation is in English; the README was rewritten with screenshots and installation from source for any Linux; release notes in `docs/release-0.3.0.md`.
- Fixed: in the editor the whole text of a list was coloured like a keyword; now only the rule of a horizontal line is.

## 0.2.0 — version 2 (2026-11-02): editor
- Added: CodeMirror 6 editor with live preview (Ctrl+E), saving (Ctrl+S), protection against losing unsaved changes.
- Added: tabs and a single window per user (`mdview file.md` adds a tab to the open window).
- Added: themes as files (`~/.config/mdview/themes/*.css`, Ctrl+Shift+T) and a contents panel (Ctrl+Shift+O).
- Added: start screen with an open button and a list of all commands.
- Added: new file (Ctrl+N) and "Save as" (Ctrl+Shift+S).
- Added: editor: light highlighting of the line with the cursor, a tidier search and replace bar.
- Added: the divider between the editor and the preview is draggable; Ctrl+Shift+E leaves only the editor.
- Added: Ctrl+Shift+S while reading saves a copy of the file (including read-only files).
- Fixed: the file watcher kept reloading the document in a loop.
- Installer: `mdview_0.2.0_amd64.deb`.

## 0.1.0 — version 1 (2026-10-25 … 2026-11-01): viewer
- Markdown, KaTeX formulas, code highlighting, tables, images, MDX, search, heading strip, links and history,
  live reload, a Tauri 2 desktop window and a `.deb` package.
