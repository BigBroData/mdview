/**
 * Reader settings that survive restarts: text column width, text size, theme, contents panel
 * and how the editing area is shared between the editor and the preview.
 * Pure functions here; the storage is injected so tests need no browser.
 */
export const WIDTHS = ["column", "wide", "full"] as const;
export type Width = (typeof WIDTHS)[number];

export const ZOOM_MIN = 12;
export const ZOOM_MAX = 28;
export const ZOOM_STEP = 1;
export const ZOOM_DEFAULT = 17;

export interface Settings {
  width: Width;
  /** Base text size in CSS pixels. */
  zoom: number;
  /** Name of the chosen theme; empty means the app's own colours. */
  theme: string;
  /** Whether the contents panel at the left edge is shown. */
  toc: boolean;
  /** Width of the contents panel in CSS pixels; its divider changes it. */
  tocWidth: number;
  /** Share of the editing area taken by the editor; the preview gets the rest. */
  split: number;
  /** Whether the preview stands beside the editor; off means the editor alone. */
  preview: boolean;
}

export const SPLIT_MIN = 0.25;
export const SPLIT_MAX = 0.75;
export const SPLIT_DEFAULT = 0.5;

export const TOC_MIN = 192;
export const TOC_MAX = 480;
export const TOC_DEFAULT = 256;

export const DEFAULT_SETTINGS: Settings = {
  width: "column",
  zoom: ZOOM_DEFAULT,
  theme: "",
  toc: false,
  tocWidth: TOC_DEFAULT,
  split: SPLIT_DEFAULT,
  preview: true,
};

export function clampSplit(value: number): number {
  if (!Number.isFinite(value)) return SPLIT_DEFAULT;
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
}

export function clampTocWidth(value: number): number {
  if (!Number.isFinite(value)) return TOC_DEFAULT;
  return Math.min(TOC_MAX, Math.max(TOC_MIN, Math.round(value)));
}

export function nextWidth(current: Width): Width {
  const index = WIDTHS.indexOf(current);
  return WIDTHS[(index + 1) % WIDTHS.length] ?? "column";
}

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return ZOOM_DEFAULT;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value)));
}

export function isWidth(value: unknown): value is Width {
  return typeof value === "string" && (WIDTHS as readonly string[]).includes(value);
}

/** The subset of Storage we use; `localStorage` fits, so does a Map-backed fake. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = "mdview.settings";

export function loadSettings(store: KeyValueStore | null): Settings {
  if (!store) return { ...DEFAULT_SETTINGS };
  try {
    const raw = store.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return { ...DEFAULT_SETTINGS };
    const candidate = parsed as Partial<Record<keyof Settings, unknown>>;
    return {
      width: isWidth(candidate.width) ? candidate.width : DEFAULT_SETTINGS.width,
      zoom: typeof candidate.zoom === "number" ? clampZoom(candidate.zoom) : DEFAULT_SETTINGS.zoom,
      theme:
        typeof candidate.theme === "string" && candidate.theme.length <= 100
          ? candidate.theme
          : DEFAULT_SETTINGS.theme,
      toc: typeof candidate.toc === "boolean" ? candidate.toc : DEFAULT_SETTINGS.toc,
      tocWidth:
        typeof candidate.tocWidth === "number"
          ? clampTocWidth(candidate.tocWidth)
          : DEFAULT_SETTINGS.tocWidth,
      split:
        typeof candidate.split === "number" ? clampSplit(candidate.split) : DEFAULT_SETTINGS.split,
      preview:
        typeof candidate.preview === "boolean" ? candidate.preview : DEFAULT_SETTINGS.preview,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(store: KeyValueStore | null, settings: Settings): void {
  if (!store) return;
  try {
    store.setItem(KEY, JSON.stringify(settings));
  } catch {
    // private mode or blocked storage: the setting still applies for this run
  }
}

/** `localStorage` can throw on access in some browser modes; treat that as "none". */
export function browserStore(): KeyValueStore | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
