import { isTauri } from "@tauri-apps/api/core";
import DOMPurify from "dompurify";
import { isMdxName, renderMarkdown } from "../render/markdown.ts";
import { createHtmlSanitizer } from "../render/sanitize.ts";
import { createCodeCopy } from "./code-copy.ts";
import { createDiagrams } from "./diagrams.ts";
import { createEditing } from "./editing.ts";
import { createHelp } from "./help.ts";
import type { Entry } from "./history.ts";
import { chordKey } from "./keys.ts";
import { classifyLink } from "./links.ts";
import { createOutline } from "./outline.ts";
import { siblingPath, withMarkdownExtension } from "./paths.ts";
import { createBrowserPlatform } from "./platform/browser.ts";
import { createTauriPlatform } from "./platform/tauri.ts";
import type { Document, Platform } from "./platform/types.ts";
import { createSearch } from "./search.ts";
import {
  browserStore,
  clampSplit,
  clampTocWidth,
  clampZoom,
  loadSettings,
  nextWidth,
  type Settings,
  SPLIT_DEFAULT,
  saveSettings,
  TOC_DEFAULT,
  TOC_MAX,
  TOC_MIN,
  ZOOM_DEFAULT,
  ZOOM_STEP,
} from "./settings.ts";
import { createSplit, SPLIT_KEY_STEP, shareAt, TOC_KEY_STEP, widthAt } from "./split.ts";
import { type Capabilities, createStartScreen } from "./start-screen.ts";
import { createTabBar } from "./tabbar.ts";
import { createTabs, type Tab } from "./tabs.ts";
import { createThemePicker } from "./themepicker.ts";
import {
  displayName,
  findTheme,
  loadThemeCache,
  mergeThemes,
  SYSTEM_THEME,
  saveThemeCache,
  type Theme,
} from "./themes.ts";
import { BUILTIN_THEMES } from "./themes-builtin.ts";
import { createToc } from "./toc.ts";

/**
 * The page: render a document, re-render when the host says it changed,
 * open another one on Ctrl+O or drag-and-drop where the host allows it.
 * Everything heavy (parsing, math, highlighting) happens here, so the same
 * code runs in the browser stage and inside the Tauri window.
 *
 * Links: #anchors scroll, links to other Markdown files open in this window
 * (Alt+Left / Alt+Right go back and forward), web links open in the browser.
 *
 * Tabs: Ctrl+O, a drop, a second start of the app and Ctrl+click on a link open a document
 * in a tab of this window; every tab has its own history. Ctrl+W closes, Ctrl+Tab and
 * Ctrl+1..9 switch. Only the active tab is watched for changes (the host holds one document).
 *
 * Themes: CSS files in ~/.config/mdview/themes redefine the colour tokens; Ctrl+Shift+T
 * opens the switcher (docs/themes.md).
 *

 * Editing (v2): Ctrl+E turns the shown document into an editor with a live preview
 * (editing.ts); Ctrl+S saves. Unsaved changes are never dropped without asking.
 *
 * Keys: Ctrl+O open · Ctrl+W close tab · Ctrl+F find · Ctrl+Shift+O contents panel · Ctrl+Shift+W column width · Ctrl+= / Ctrl+- / Ctrl+0 text size
 */
const doc = mustFind("doc");
const scroller = mustFind("scroller");
const status = mustFind("status");
const outline = createOutline(mustFind("outline"), doc, scroller);
const search = createSearch(mustFind("search"), doc, scroller, outline);
const toc = createToc(mustFind("toc"), doc, scroller, (id) => jumpToAnchor(id));
// Every code block carries a copy button; a drawn diagram needs its button hung again.
const codeCopy = createCodeCopy({ root: doc, status: (message) => showStatus(message, 1200) });
// ```mermaid blocks become pictures once the library has loaded; the page is taller afterwards.
const diagrams = createDiagrams({
  root: doc,
  onLayout() {
    outline.update();
    toc.update();
    codeCopy.update();
  },
});
const platform: Platform = isTauri() ? createTauriPlatform() : createBrowserPlatform();
const store = browserStore();
let settings: Settings = loadSettings(store);

const tabs = createTabs();
const tabBar = createTabBar(mustFind("tabs"), {
  select: (id) => serial(() => switchTo(id)),
  close: (id) => serial(() => closeTab(id)),
});

/**
 * The host holds one open document, so everything that changes it (opening,
 * switching, closing, reloading) runs one after another.
 */
let queue: Promise<void> = Promise.resolve();
function serial(task: () => Promise<void>): void {
  queue = queue.then(task).catch((error: unknown) => showStatus(String(error)));
}

const activeHistory = () => tabs.active()?.history;

const editing = createEditing({
  platform,
  tabs,
  section: mustFind("editor"),
  host: mustFind("editor-host"),
  stateLabel: mustFind("editor-state"),
  saveButton: mustFind("editor-save") as HTMLButtonElement,
  doneButton: mustFind("editor-done") as HTMLButtonElement,
  scroller,
  doc,
  renderPreview: (tab, text) =>
    render({ path: tab.path, name: tab.name, text, editable: true }, { force: true }),
  renderView: (document_) => render(document_, { force: true }),
  refreshTabs: () => tabBar.update(tabs.all(), tabs.active()?.id),
  status: (message, hideAfterMs) => showStatus(message, hideAfterMs),
  run: serial,
});
let lastText: string | null = null;
let currentPath = "";
/** Filled once at start from the host; shown on the start screen and in the shortcuts window. */
let appVersion = "";

/** Raw HTML of a document passes through this (src/render/sanitize.ts). */
const sanitizeHtml = createHtmlSanitizer(DOMPurify);

interface RenderOptions {
  /** Render even if the text is the same as before (a different file). */
  force?: boolean;
  /** Where to scroll; default keeps the current position (a reload). */
  scrollTop?: number;
}

function render(document_: Document, options: RenderOptions = {}): void {
  if (!options.force && document_.text === lastText) return; // the save did not change the text
  lastText = document_.text;
  currentPath = document_.path;
  const scrollTop = options.scrollTop ?? scroller.scrollTop;
  const started = performance.now();
  doc.innerHTML = renderMarkdown(document_.text, {
    assetBase: platform.assetBase,
    mdx: isMdxName(document_.name),
    sanitize: sanitizeHtml,
    sourceLines: tabs.active()?.edit !== undefined, // the editor keeps the preview beside the cursor
  });
  // Synchronous on purpose: requestAnimationFrame does not fire in a hidden
  // tab, and the strip must be right whenever the page becomes visible.
  scroller.scrollTop = scrollTop;
  outline.update();
  toc.update();
  diagrams.update();
  codeCopy.update();
  search.refresh(); // the old <mark>s went away with the old HTML
  // Keyboard scrolling (PgDn, Space, arrows) goes to the focused scroller.
  if (document.activeElement === document.body) scroller.focus({ preventScroll: true });
  if (document_.name) document.title = document_.name;
  const tab = tabs.active();
  if (tab) {
    tab.path = document_.path;
    tab.name = document_.name;
    tab.editable = document_.editable === true;
  }
  tabBar.update(tabs.all(), tab?.id);
  console.debug(`mdview: rendered in ${(performance.now() - started).toFixed(1)} ms`);
}

/** Runs a loader and reports failures in the status pill; null means nothing to show. */
async function load(
  loader: () => Promise<Document | null>,
  missingMessage: string,
): Promise<Document | null> {
  let loaded: Document | null;
  try {
    loaded = await loader();
  } catch (error) {
    showStatus(String(error));
    return null;
  }
  if (loaded === null) {
    if (missingMessage) showStatus(missingMessage); // empty: the user cancelled a dialog
    return null;
  }
  hideStatus();
  return loaded;
}

/** The open document changed on disk: show the new text where the reader is. */
async function show(loader: () => Promise<Document | null>, missingMessage: string): Promise<void> {
  const loaded = await load(loader, missingMessage);
  if (loaded) render(loaded);
}

/** Follows a link inside the active tab and records it in that tab's history. */
async function navigate(
  loader: () => Promise<Document | null>,
  missingMessage: string,
  fragment = "",
): Promise<void> {
  const tab = tabs.active();
  const loaded = await load(loader, missingMessage);
  if (!loaded || !tab) return;
  tab.history.saveScroll(scroller.scrollTop);
  render(loaded, { force: true, scrollTop: 0 });
  if (fragment) scrollToId(fragment);
  tab.history.push({ path: loaded.path, scrollTop: scroller.scrollTop });
}

/**
 * Shows a document in a tab: the tab that already shows it, else a new one.
 * Returns the tab, or undefined when the document could not be loaded.
 */
async function openInTab(
  loader: () => Promise<Document | null>,
  missingMessage: string,
  fragment = "",
): Promise<Tab | undefined> {
  const loaded = await load(loader, missingMessage);
  if (!loaded) return undefined;
  const from = tabs.active();
  from?.history.saveScroll(scroller.scrollTop);
  editing.park(from);
  const existing = tabs.find(loaded.path);
  if (existing) {
    tabs.activate(existing.id);
    const scrollTop =
      existing === from ? scroller.scrollTop : (existing.history.current()?.scrollTop ?? 0);
    present(existing, loaded, scrollTop);
    if (fragment && scrollToId(fragment)) {
      existing.history.push({ path: loaded.path, scrollTop: scroller.scrollTop });
    }
    return existing;
  }
  const tab = tabs.add(loaded.path, loaded.name);
  present(tab, loaded, 0);
  if (fragment) scrollToId(fragment);
  tab.history.push({ path: loaded.path, scrollTop: scroller.scrollTop });
  return tab;
}

/** Shows the document of a tab that just came to the front, as text or in the editor. */
function present(tab: Tab, loaded: Document, scrollTop: number): void {
  if (tab.edit) {
    editing.arrive(tab, loaded);
    return;
  }
  render(loaded, { force: true, scrollTop });
  editing.refresh();
}

/** Opens several documents as tabs; the first of them ends up in front. */
function openPaths(paths: string[]): void {
  const openPath = platform.openPath;
  if (!openPath || paths.length === 0) return;
  serial(async () => {
    let first: Tab | undefined;
    for (const path of paths) {
      const tab = await openInTab(() => openPath(path), `File not found: ${path}`);
      first ??= tab;
    }
    if (first && first !== tabs.active()) await showTab(first);
  });
}

/** Brings an existing tab to the front: the host loads its document, the page restores its place. */
async function showTab(target: Tab): Promise<boolean> {
  const openPath = platform.openPath;
  if (!openPath) return false;
  const from = tabs.active();
  const loaded = await load(() => openPath(target.path), `Cannot open ${target.path}`);
  if (!loaded) return false;
  from?.history.saveScroll(scroller.scrollTop);
  editing.park(from);
  tabs.activate(target.id);
  present(target, loaded, target.history.current()?.scrollTop ?? 0);
  return true;
}

async function switchTo(id: number): Promise<void> {
  const target = tabs.all().find((tab) => tab.id === id);
  if (target && target !== tabs.active()) await showTab(target);
}

async function closeTab(id: number): Promise<void> {
  const closing = tabs.all().find((tab) => tab.id === id);
  if (!closing) return;
  if (!(await editing.confirmClose([closing]))) return;
  const wasActive = tabs.active()?.id === id;
  if (wasActive) editing.park(closing);
  let next = tabs.remove(id);
  if (wasActive) {
    // A tab whose file vanished cannot be shown; drop it too and try its neighbour.
    while (next && !(await showTab(next))) next = tabs.remove(next.id);
    if (!next) {
      // The last tab closed: the window stays, with the start screen (Ctrl+Q quits).
      lastText = null;
      document.title = "mdview";
      showEmptyState();
    }
  }
  editing.refresh();
  tabBar.update(tabs.all(), tabs.active()?.id);
  if (tabs.all().length === 0) await platform.closeDocument?.();
}

/** Ctrl+Q and the window's own close button: ask about unsaved work, then close the window. */
function quit(): void {
  serial(async () => {
    if (!(await editing.confirmClose(tabs.all()))) return;
    await platform.reportDirty?.(false, false);
    platform.closeWindow?.();
  });
}

/** Back / forward: same document just scrolls, another one is loaded. */
async function visit(entry: Entry): Promise<void> {
  if (entry.path === currentPath || !platform.openPath) {
    scroller.scrollTop = entry.scrollTop;
    return;
  }
  const openPath = platform.openPath;
  const loaded = await load(() => openPath(entry.path), `Cannot open ${entry.path}`);
  if (loaded) render(loaded, { force: true, scrollTop: entry.scrollTop });
}

function goBack(): void {
  if (editing.isEditing()) return; // a replaced document would take the text being edited with it
  const history = activeHistory();
  history?.saveScroll(scroller.scrollTop);
  const entry = history?.back();
  if (entry) serial(() => visit(entry));
}

function goForward(): void {
  if (editing.isEditing()) return;
  const history = activeHistory();
  history?.saveScroll(scroller.scrollTop);
  const entry = history?.forward();
  if (entry) serial(() => visit(entry));
}

function scrollToId(id: string): boolean {
  const target = id === "" ? doc : doc.querySelector(`#${CSS.escape(id)}`);
  if (!target) return false;
  if (target === doc) scroller.scrollTop = 0;
  else target.scrollIntoView({ block: "start" });
  return true;
}

/** Scrolls to a heading and records the jump, so Alt+Left comes back to where the reader was. */
function jumpToAnchor(id: string): void {
  const history = activeHistory();
  history?.saveScroll(scroller.scrollTop);
  if (scrollToId(id)) {
    history?.push({ path: currentPath, scrollTop: scroller.scrollTop });
    editing.revealHeading(id);
  }
}

/** A click on a link; with `inNewTab` (Ctrl+click, middle button) a document link opens as a tab. */
function followLink(event: MouseEvent, inNewTab: boolean): void {
  const anchor = (event.target as Element).closest("a[href]");
  if (!anchor) return;
  const link = classifyLink(anchor.getAttribute("href") ?? "");
  event.preventDefault();
  if (link.kind === "anchor") {
    jumpToAnchor(link.id);
  } else if (link.kind === "document") {
    const openLink = platform.openLink;
    if (!openLink) return;
    const missing = `File not found: ${link.path}`;
    if (inNewTab || editing.isEditing()) {
      serial(async () => {
        await openInTab(() => openLink(link.path), missing, link.fragment);
      });
    } else serial(() => navigate(() => openLink(link.path), missing, link.fragment));
  } else if (link.kind === "external") {
    void platform.openExternal?.(link.url);
  }
}

/** Ctrl+N: asks where the new file goes, creates it empty, opens it in a tab and starts editing. */
function newFile(): void {
  const { chooseSavePath, createDocument, openPath } = platform;
  if (!chooseSavePath || !createDocument || !openPath) return;
  serial(async () => {
    const from = tabs.active()?.path ?? "";
    const chosen = await chooseSavePath("New Markdown file", siblingPath(from, "Untitled.md"));
    if (chosen === null) return;
    let path: string;
    try {
      path = await createDocument(withMarkdownExtension(chosen));
    } catch (error) {
      showStatus(`Cannot create: ${String(error)}`, 6000);
      return;
    }
    const tab = await openInTab(() => openPath(path), `Cannot open ${path}`);
    if (tab) await editing.toggle();
  });
}

/** Ctrl+Shift+S while reading: copies the shown file under a new name and opens the copy in a tab. */
function saveCopy(): void {
  const { chooseSavePath, copyDocument, openPath } = platform;
  const tab = tabs.active();
  if (!chooseSavePath || !copyDocument || !openPath || !tab) return;
  serial(async () => {
    const chosen = await chooseSavePath("Save a copy", tab.path);
    if (chosen === null) return;
    let path: string;
    try {
      path = await copyDocument(tab.path, withMarkdownExtension(chosen));
    } catch (error) {
      showStatus(`Cannot save a copy: ${String(error)}`, 6000);
      return;
    }
    await openInTab(() => openPath(path), `Cannot open ${path}`);
  });
}

/** What this host can do; decides which commands the start screen and the shortcuts window list. */
function capabilities(): Capabilities {
  return {
    open: platform.openFile !== undefined,
    create: platform.createDocument !== undefined && platform.chooseSavePath !== undefined,
    drop: platform.onFileDropped !== undefined,
    tabs: platform.openPath !== undefined,
    edit: platform.saveDocument !== undefined,
    saveAs: platform.saveDocumentAs !== undefined && platform.chooseSavePath !== undefined,
    quit: platform.closeWindow !== undefined,
  };
}

const help = createHelp(capabilities, () => appVersion);

function showEmptyState(): void {
  const openFile = platform.openFile;
  const caps = capabilities();
  const onOpen = openFile
    ? () =>
        serial(async () => {
          await openInTab(openFile, "");
        })
    : undefined;
  doc.replaceChildren(createStartScreen(caps, onOpen, appVersion));
  scroller.scrollTop = 0;
}

let statusTimer: ReturnType<typeof setTimeout> | undefined;

function showStatus(message: string, hideAfterMs?: number): void {
  status.textContent = message;
  status.hidden = false;
  if (statusTimer !== undefined) clearTimeout(statusTimer);
  if (hideAfterMs !== undefined) statusTimer = setTimeout(hideStatus, hideAfterMs);
}

function hideStatus(): void {
  status.hidden = true;
}

function mustFind(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing #${id}`);
  return element;
}

// --- reader settings --------------------------------------------------------

// --- themes -----------------------------------------------------------------

/** One <style> element carries the active theme; it comes last, so it wins over app.css. */
const themeStyle = document.createElement("style");
themeStyle.id = "theme-css";
themeStyle.textContent = loadThemeCache(store); // paint the last theme at once, before the host answers
document.head.append(themeStyle);

let themes: Theme[] = mergeThemes(BUILTIN_THEMES, []);
let themeDir = "";

/** Shows a theme (the empty name is the app's own colours); does not remember it. */
function showTheme(name: string): string {
  const theme = name === SYSTEM_THEME ? undefined : findTheme(themes, name);
  const css = theme?.css ?? "";
  if (themeStyle.textContent !== css) themeStyle.textContent = css;
  if (theme) document.documentElement.dataset.theme = theme.name;
  else delete document.documentElement.dataset.theme;
  diagrams.refresh(); // the pictures use the page's colours
  return css;
}

// Without a chosen theme the page follows the system's light or dark; so do the pictures.
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", () => diagrams.refresh());

/** Reads the theme files again, so a file the user or an agent just wrote shows up. */
async function refreshThemes(): Promise<void> {
  try {
    const list = await platform.loadThemes?.();
    themes = mergeThemes(BUILTIN_THEMES, list?.themes ?? []);
    themeDir = list?.dir ?? "";
  } catch (error) {
    console.error("mdview: cannot read themes", error);
  }
  if (!themePicker.isOpen()) saveThemeCache(store, showTheme(settings.theme));
}

const themePicker = createThemePicker(mustFind("themes"), {
  refresh: refreshThemes,
  themes: () => themes,
  dir: () => themeDir,
  current: () => settings.theme,
  preview: (name) => void showTheme(name),
  choose(name) {
    settings = { ...settings, theme: name };
    saveSettings(store, settings);
    saveThemeCache(store, showTheme(name));
    showStatus(`Theme: ${displayName(name)}`, 1200);
    scroller.focus({ preventScroll: true });
  },
});

// --- reader settings --------------------------------------------------------

const WIDTH_LABEL = { column: "Width: column", wide: "Width: wide", full: "Width: full" } as const;

const previewButton = mustFind("editor-preview");
const splitHandle = mustFind("editor-split");
const tocSplitHandle = mustFind("toc-split");
// The separator's announced bounds come from the settings, not from a second copy in the HTML.
tocSplitHandle.setAttribute("aria-valuemin", String(TOC_MIN));
tocSplitHandle.setAttribute("aria-valuemax", String(TOC_MAX));

/** The editing area: how it is shared, and whether the preview is there at all. */
function applyLayout(): void {
  const root = document.documentElement;
  root.style.setProperty("--split", String(settings.split));
  root.style.setProperty("--toc-width", `${settings.tocWidth}px`);
  if (settings.preview) delete root.dataset.preview;
  else root.dataset.preview = "off";
  previewButton.setAttribute("aria-pressed", String(settings.preview));
  splitHandle.setAttribute("aria-valuenow", String(Math.round(settings.split * 100)));
  tocSplitHandle.setAttribute("aria-valuenow", String(settings.tocWidth));
}

function applySettings(): void {
  document.documentElement.dataset.width = settings.width;
  document.documentElement.style.setProperty("--text-size", `${settings.zoom}px`);
  applyLayout();
  toc.setVisible(settings.toc);
  saveSettings(store, settings);
  outline.update(); // heading positions change with width and size
  toc.update();
}

/** Ctrl+Shift+E and the "Preview" button: the editor alone, or beside its preview. */
function togglePreview(): void {
  if (!editing.isEditing()) {
    showStatus("The preview can be hidden while editing (Ctrl+E).", 2500);
    return;
  }
  changeSettings(
    { preview: !settings.preview },
    settings.preview ? "Preview: hidden" : "Preview: shown",
  );
  editing.previewToggled();
}

createSplit({
  handle: splitHandle,
  first: mustFind("editor"),
  last: scroller,
  measure: (x, origin) => shareAt(x, origin.left, origin.right),
  keyStep: SPLIT_KEY_STEP,
  resetValue: SPLIT_DEFAULT,
  get: () => settings.split,
  set(share, final) {
    settings = { ...settings, split: clampSplit(share) };
    applyLayout();
    if (final) {
      saveSettings(store, settings);
      editing.previewToggled(); // the preview moved: line it up with the editor again
    }
  },
});
createSplit({
  handle: tocSplitHandle,
  first: mustFind("toc"),
  last: scroller,
  measure: widthAt,
  keyStep: TOC_KEY_STEP,
  resetValue: TOC_DEFAULT,
  get: () => settings.tocWidth,
  set(width, final) {
    settings = { ...settings, tocWidth: clampTocWidth(width) };
    applyLayout();
    if (final) saveSettings(store, settings);
  },
});
previewButton.addEventListener("click", () => togglePreview());

function changeSettings(change: Partial<Settings>, hint: string): void {
  settings = { ...settings, ...change };
  applySettings();
  showStatus(hint, 1200);
}

/** The focus is where a typed "?" is text, not a command. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest("input, textarea, [contenteditable], .cm-editor") !== null
  );
}

function handleShortcut(event: KeyboardEvent): boolean {
  const ctrl = event.ctrlKey || event.metaKey;
  const key = chordKey(event);
  if (key === "F1" || (event.key === "?" && !ctrl && !event.altKey && !isTyping(event.target))) {
    help.toggle();
    return true;
  }
  if (key === "F3") {
    if (search.isOpen()) search.step(event.shiftKey ? -1 : 1);
    else search.open();
    return true;
  }
  if (key === "Escape" && search.isOpen()) {
    search.close();
    return true;
  }
  if (event.altKey && (key === "ArrowLeft" || key === "ArrowRight")) {
    if (key === "ArrowLeft") goBack();
    else goForward();
    return true;
  }
  if (!ctrl) return false;
  if (!event.shiftKey && key === "f") {
    search.open();
    return true;
  }
  if (!event.shiftKey && key === "o" && platform.openFile) {
    const openFile = platform.openFile;
    serial(async () => {
      await openInTab(openFile, "");
    });
    return true;
  }
  if (!event.shiftKey && key === "n" && platform.createDocument) {
    newFile();
    return true;
  }
  if (event.shiftKey && key === "s" && tabs.active() && platform.saveDocumentAs) {
    if (editing.isEditing()) {
      serial(async () => {
        await editing.saveAs();
      });
    } else saveCopy();
    return true;
  }
  if (event.shiftKey && key === "e") {
    togglePreview();
    return true;
  }
  if (!event.shiftKey && key === "e") {
    serial(() => editing.toggle());
    return true;
  }
  if (!event.shiftKey && key === "s" && editing.isEditing()) {
    serial(async () => {
      await editing.save();
    });
    return true;
  }
  if (!event.shiftKey && key === "q" && platform.closeWindow) {
    quit();
    return true;
  }
  if (!event.shiftKey && key === "w" && tabs.active()) {
    const tab = tabs.active();
    if (tab) serial(() => closeTab(tab.id));
    return true;
  }
  if (key === "Tab" || key === "PageDown" || key === "PageUp") {
    const backwards = key === "PageUp" || (key === "Tab" && event.shiftKey);
    const target = tabs.step(backwards ? -1 : 1);
    if (target) serial(() => switchTo(target.id));
    return target !== undefined;
  }
  if (!event.shiftKey && key >= "1" && key <= "9") {
    // Like a browser: Ctrl+1..8 pick that tab, Ctrl+9 the last one.
    const target = key === "9" ? tabs.all().at(-1) : tabs.at(Number(key) - 1);
    if (target) serial(() => switchTo(target.id));
    return target !== undefined;
  }
  if (event.shiftKey && key === "o") {
    changeSettings({ toc: !settings.toc }, settings.toc ? "Contents: hidden" : "Contents: shown");
    return true;
  }
  if (event.shiftKey && key === "t") {
    if (themePicker.isOpen()) themePicker.close();
    else void themePicker.open();
    return true;
  }
  if (event.shiftKey && key === "w") {
    const width = nextWidth(settings.width);
    changeSettings({ width }, WIDTH_LABEL[width]);
    return true;
  }
  if (key === "+") {
    const zoom = clampZoom(settings.zoom + ZOOM_STEP);
    changeSettings({ zoom }, `Text size: ${zoom}px`);
    return true;
  }
  if (key === "-") {
    const zoom = clampZoom(settings.zoom - ZOOM_STEP);
    changeSettings({ zoom }, `Text size: ${zoom}px`);
    return true;
  }
  if (key === "0") {
    changeSettings({ zoom: ZOOM_DEFAULT }, `Text size: ${ZOOM_DEFAULT}px`);
    return true;
  }
  return false;
}

// --- wiring ---------------------------------------------------------------

applySettings();
void refreshThemes();
// Back from the editor where the theme file was just changed: pick the change up.
window.addEventListener("focus", () => void refreshThemes());

platform.onConnectionLost?.((lost) => {
  if (lost) showStatus("Connection to viewer lost — reconnecting…");
  else hideStatus();
});

platform.watch(() => {
  serial(() =>
    tabs.active()?.edit
      ? editing.diskChanged()
      : show(platform.reload, "File not found. Last rendered version is shown."),
  );
});

// The window was asked to close: if anything is unsaved, ask first.
platform.onCloseRequested?.(quit);

window.addEventListener("keydown", (event) => {
  if (event.defaultPrevented) return; // the editor already took this key
  if (handleShortcut(event)) event.preventDefault();
});

platform.onFileDropped?.(openPaths);
platform.onOpenRequest?.(openPaths);

doc.addEventListener("click", (event) => {
  if (event.button === 0) followLink(event, event.ctrlKey || event.metaKey);
});
doc.addEventListener("auxclick", (event) => {
  if (event.button === 1) followLink(event, true);
});
// Mouse side buttons, like in a browser.
window.addEventListener("mouseup", (event) => {
  if (event.button === 3) goBack();
  else if (event.button === 4) goForward();
  else return;
  event.preventDefault();
});

let scrollTicking = false;
scroller.addEventListener(
  "scroll",
  () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      outline.track();
      toc.track();
      scrollTicking = false;
    });
  },
  { passive: true },
);

// Images loading and window resizes move the headings; keep the strip honest.
const relayout = () => {
  outline.update();
  toc.update();
};
new ResizeObserver(relayout).observe(doc);
window.addEventListener("resize", relayout);

void (async () => {
  // The version is only a label: fetch it in parallel, never ahead of the first document.
  const versionPromise = platform.version().catch(() => "");
  let initial: Document | null = null;
  try {
    initial = await platform.initial();
  } catch (error) {
    showStatus(String(error));
  }
  appVersion = await versionPromise;
  if (!initial) {
    showEmptyState();
    return;
  }
  const first = tabs.add(initial.path, initial.name);
  render(initial);
  first.history.push({ path: initial.path, scrollTop: 0 });
  // More files on the command line open as tabs behind the first one.
  const more = await platform.initialPaths?.().catch(() => []);
  const openPath = platform.openPath;
  if (!more || more.length === 0 || !openPath) return;
  serial(async () => {
    for (const path of more) await openInTab(() => openPath(path), `File not found: ${path}`);
    if (tabs.active() !== first) await showTab(first);
  });
})();
