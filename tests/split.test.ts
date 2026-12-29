import { describe, expect, test } from "bun:test";
import {
  SPLIT_DEFAULT,
  SPLIT_MAX,
  SPLIT_MIN,
  TOC_DEFAULT,
  TOC_MAX,
  TOC_MIN,
} from "../src/client/settings.ts";
import { createSplit, type SplitDeps, shareAt, widthAt } from "../src/client/split.ts";

describe("shareAt", () => {
  test("is the pointer's place across the editing area", () => {
    expect(shareAt(400, 0, 1000)).toBeCloseTo(0.4);
    expect(shareAt(300, 100, 900)).toBeCloseTo(0.25);
    expect(shareAt(500, 100, 900)).toBeCloseTo(0.5);
  });

  test("neither pane can be dragged shut", () => {
    expect(shareAt(0, 0, 1000)).toBe(SPLIT_MIN);
    expect(shareAt(-50, 0, 1000)).toBe(SPLIT_MIN);
    expect(shareAt(1000, 0, 1000)).toBe(SPLIT_MAX);
    expect(shareAt(5000, 0, 1000)).toBe(SPLIT_MAX);
  });

  test("an empty or reversed area falls back to the middle", () => {
    expect(shareAt(10, 500, 500)).toBe(SPLIT_DEFAULT);
    expect(shareAt(10, 600, 500)).toBe(SPLIT_DEFAULT);
  });
});

describe("widthAt", () => {
  const reading = { x: 356, value: TOC_DEFAULT, left: 0, right: 1000 };

  test("reading mode: the panel follows the pointer to the right of its fixed left edge", () => {
    expect(widthAt(456, reading)).toBe(356);
    expect(widthAt(reading.x, reading)).toBe(TOC_DEFAULT);
    expect(widthAt(300, reading)).toBe(200);
  });

  test("edit mode (left > right): dragging the divider left widens the panel", () => {
    const editing = { x: 356, value: TOC_DEFAULT, left: 700, right: 300 };
    expect(widthAt(editing.x, editing)).toBe(TOC_DEFAULT);
    expect(widthAt(300, editing)).toBe(312);
    expect(widthAt(400, editing)).toBe(212);
  });

  test("the panel cannot be dragged shut or across the window", () => {
    expect(widthAt(0, reading)).toBe(TOC_MIN);
    expect(widthAt(-50, reading)).toBe(TOC_MIN);
    expect(widthAt(10_000, reading)).toBe(TOC_MAX);
  });

  test("a nonsense drag falls back to the default width", () => {
    expect(widthAt(Number.NaN, reading)).toBe(TOC_DEFAULT);
    expect(widthAt(Number.POSITIVE_INFINITY, reading)).toBe(TOC_DEFAULT);
  });
});

describe("createSplit", () => {
  /** Wires createSplit against plain elements and records every applied value. */
  function wired(resetValue = 100) {
    const handle = document.createElement("div");
    const applied: number[] = [];
    const deps: SplitDeps = {
      handle,
      first: document.createElement("div"),
      last: document.createElement("div"),
      measure: (x) => x / 2,
      keyStep: 10,
      resetValue,
      get: () => applied.at(-1) ?? 50,
      set: (value) => applied.push(value),
    };
    createSplit(deps);
    return { handle, applied };
  }

  test("a double click resets the value", async () => {
    const { JSDOM } = await import("jsdom");
    const dom = new JSDOM("");
    const previous = globalThis.document;
    globalThis.document = dom.window.document;
    try {
      const { handle, applied } = wired();
      handle.dispatchEvent(new dom.window.MouseEvent("dblclick"));
      expect(applied).toEqual([100]);
    } finally {
      globalThis.document = previous;
    }
  });

  test("the arrows step and Home resets, other keys are ignored", async () => {
    const { JSDOM } = await import("jsdom");
    const dom = new JSDOM("");
    const previous = globalThis.document;
    globalThis.document = dom.window.document;
    try {
      const { handle, applied } = wired();
      const press = (key: string) =>
        handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key, cancelable: true }));
      press("ArrowRight");
      press("ArrowLeft");
      press("Home");
      press("A");
      expect(applied).toEqual([60, 50, 100]);
    } finally {
      globalThis.document = previous;
    }
  });
});
