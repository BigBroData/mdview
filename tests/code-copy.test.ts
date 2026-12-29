import { describe, expect, test } from "bun:test";

/** Waits one macrotask: the copy promise settles, the button flips to "Copied". */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("code copy buttons", () => {
  test("update() hangs one button on every block, and a click copies the exact code", async () => {
    const { JSDOM } = await import("jsdom");
    const { createCodeCopy } = await import("../src/client/code-copy.ts");
    const dom = new JSDOM("");
    const previousDocument = globalThis.document;
    const previousNavigator = globalThis.navigator;
    globalThis.document = dom.window.document;
    let copied = "";
    Object.defineProperty(globalThis, "navigator", {
      value: {
        clipboard: {
          writeText: (text: string) => {
            copied = text;
            return Promise.resolve();
          },
        },
      },
      configurable: true,
    });
    try {
      const root = dom.window.document.createElement("div");
      const block = dom.window.document.createElement("div");
      block.className = "code-block";
      const code = dom.window.document.createElement("code");
      code.textContent = "let a = 1;";
      block.append(code);
      const mermaid = dom.window.document.createElement("div");
      mermaid.className = "mermaid-block";
      mermaid.dataset.source = "graph TD; A-->B;";
      root.append(block, mermaid);
      dom.window.document.body.append(root);

      let told = "";
      const api = createCodeCopy({ root, status: (message) => (told = message) });
      api.update();
      api.update(); // a second pass must not stack buttons
      const buttons = root.querySelectorAll<HTMLButtonElement>("button.code-copy");
      expect(buttons.length).toBe(2);

      buttons[0]?.click();
      await settle();
      expect(copied).toBe("let a = 1;");
      expect(told).toBe("Copied");
      expect(buttons[0]?.textContent).toBe("Copied");
      expect(buttons[0]?.dataset.copied).toBe("");

      // A drawn diagram keeps its source in the data-attribute; it is what gets copied.
      buttons[1]?.click();
      await settle();
      expect(copied).toBe("graph TD; A-->B;");
      expect(buttons[1]?.textContent).toBe("Copied");
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: previousNavigator,
        configurable: true,
      });
      globalThis.document = previousDocument;
    }
  });

  test("only one button is lit at a time", async () => {
    const { JSDOM } = await import("jsdom");
    const { createCodeCopy } = await import("../src/client/code-copy.ts");
    const dom = new JSDOM("");
    const previousDocument = globalThis.document;
    const previousNavigator = globalThis.navigator;
    globalThis.document = dom.window.document;
    Object.defineProperty(globalThis, "navigator", {
      value: { clipboard: { writeText: () => Promise.resolve() } },
      configurable: true,
    });
    try {
      const root = dom.window.document.createElement("div");
      for (const text of ["first", "second"]) {
        const block = dom.window.document.createElement("div");
        block.className = "code-block";
        const code = dom.window.document.createElement("code");
        code.textContent = text;
        block.append(code);
        root.append(block);
      }
      dom.window.document.body.append(root);

      const api = createCodeCopy({ root });
      api.update();
      const buttons = root.querySelectorAll<HTMLButtonElement>("button.code-copy");
      buttons[0]?.click();
      await settle();
      expect(buttons[0]?.textContent).toBe("Copied");
      buttons[1]?.click();
      await settle();
      expect(buttons[0]?.textContent).toBe("Copy"); // the first went out when the second lit up
      expect(buttons[1]?.textContent).toBe("Copied");
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: previousNavigator,
        configurable: true,
      });
      globalThis.document = previousDocument;
    }
  });

  test("a host without a clipboard stays quiet instead of throwing", async () => {
    const { JSDOM } = await import("jsdom");
    const { createCodeCopy } = await import("../src/client/code-copy.ts");
    const dom = new JSDOM("");
    const previousDocument = globalThis.document;
    const previousNavigator = globalThis.navigator;
    globalThis.document = dom.window.document;
    Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
    try {
      const root = dom.window.document.createElement("div");
      const block = dom.window.document.createElement("div");
      block.className = "code-block";
      const code = dom.window.document.createElement("code");
      code.textContent = "let a = 1;";
      block.append(code);
      root.append(block);
      dom.window.document.body.append(root);

      let told = "";
      const api = createCodeCopy({ root, status: (message) => (told = message) });
      api.update();
      root.querySelector<HTMLButtonElement>("button.code-copy")?.click();
      await settle();
      expect(told).toBe(""); // the fallback (execCommand) does not exist in jsdom: no promise, no lie
      expect(root.querySelector("button")?.textContent).toBe("Copy");
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: previousNavigator,
        configurable: true,
      });
      globalThis.document = previousDocument;
    }
  });
});
