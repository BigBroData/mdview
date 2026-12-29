import { describe, expect, test } from "bun:test";

const bareCaps = () => ({
  open: false,
  create: false,
  drop: false,
  tabs: false,
  edit: false,
  saveAs: false,
  quit: false,
});

describe("help window", () => {
  test("the version line appears only when the host reports a version", async () => {
    const { JSDOM } = await import("jsdom");
    const { createHelp } = await import("../src/client/help.ts");
    const previous = globalThis.document;
    globalThis.document = new JSDOM("").window.document;
    try {
      const without = createHelp(bareCaps);
      without.toggle();
      expect(globalThis.document.querySelector(".help__version")).toBeNull();
      without.close();

      const withVersion = createHelp(bareCaps, () => "0.4.0");
      withVersion.toggle();
      const line = globalThis.document.querySelector(".help__version");
      expect(line?.textContent).toBe("mdview 0.4.0");
      withVersion.close();
      expect(globalThis.document.querySelector(".help__version")).toBeNull();
    } finally {
      globalThis.document = previous;
    }
  });
});
