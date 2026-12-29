import { clampSplit, clampTocWidth, SPLIT_DEFAULT } from "./settings.ts";

/** One arrow-key press moves the editor divider by this share of the editing area. */
export const SPLIT_KEY_STEP = 0.02;
/** One arrow-key press moves the contents-panel divider by this many pixels. */
export const TOC_KEY_STEP = 16;

/**
 * The editor's share of the editing area when the divider is at `x`; `left` is the
 * editor's left edge and `right` the preview's right edge. Kept inside the bounds
 * of the settings, so neither pane can be dragged shut.
 */
export function shareAt(x: number, left: number, right: number): number {
  const width = right - left;
  return width > 0 ? clampSplit((x - left) / width) : SPLIT_DEFAULT;
}

/** The contents panel's width for a divider dragged from `origin`. Reading mode keeps the
 * divider on the panel's right edge (`left ≤ right`), so dragging right widens the panel;
 * edit mode stands the panel on the right of the divider (`left > right`), where dragging
 * left widens it. Measured from the value at drag start, so the thin divider bar itself
 * never skews the arithmetic.
 */
export function widthAt(
  x: number,
  origin: { x: number; value: number; left: number; right: number },
): number {
  const step = origin.left <= origin.right ? x - origin.x : origin.x - x;
  return clampTocWidth(origin.value + step);
}

/** What a drag starts from: the pointer, the current value and the panes' bounds. */
export interface DragOrigin {
  x: number;
  value: number;
  left: number;
  right: number;
}

export interface SplitDeps {
  /** The thin bar between the two panes. */
  handle: HTMLElement;
  /** The panes the handle divides: it moves from `first`'s left edge to `last`'s right edge. */
  first: HTMLElement;
  last: HTMLElement;
  /** Turns a pointer position into a value (a share or pixels); pure, so tests need no DOM. */
  measure(x: number, origin: DragOrigin): number;
  /** One arrow-key press moves the value by this much (key presses bypass `measure`). */
  keyStep: number;
  /** The value a double click and the Home key restore. */
  resetValue: number;
  get(): number;
  /** Applies a value (clamped as the pane needs); `final` is false while the pointer is still moving. */
  set(value: number, final: boolean): void;
}

/**
 * Makes a divider bar draggable (pointer), adjustable by keys (← →, Home) and resettable
 * (double click). Shared by the editor/preview divider and the contents-panel divider.
 */
export function createSplit(deps: SplitDeps): void {
  const { handle, first, last } = deps;
  let dragging: DragOrigin | undefined;

  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault(); // no text selection while dragging, but that also skips the focus
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
    dragging = {
      x: event.clientX,
      value: deps.get(),
      left: first.getBoundingClientRect().left,
      right: last.getBoundingClientRect().right,
    };
    handle.dataset.dragging = "";
  });
  handle.addEventListener("pointermove", (event) => {
    if (dragging) deps.set(deps.measure(event.clientX, dragging), false);
  });
  const finish = (event: PointerEvent): void => {
    if (!dragging) return;
    deps.set(deps.measure(event.clientX, dragging), true);
    dragging = undefined;
    delete handle.dataset.dragging;
  };
  handle.addEventListener("pointerup", finish);
  // A cancelled drag delivers no usable position (clientX is often 0): stop without moving the panes.
  handle.addEventListener("pointercancel", () => {
    dragging = undefined;
    delete handle.dataset.dragging;
  });
  handle.addEventListener("dblclick", () => deps.set(deps.resetValue, true));
  handle.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") deps.set(deps.get() - deps.keyStep, true);
    else if (event.key === "ArrowRight") deps.set(deps.get() + deps.keyStep, true);
    else if (event.key === "Home") deps.set(deps.resetValue, true);
    else return;
    event.preventDefault();
  });
}
