/**
 * A copy button on every code block. The renderer wraps each fence in a
 * `<div class="code-block">` (mermaid blocks bring their own wrapper); after every render this
 * module hangs a button on the wrapper. The button is added from the DOM, never from the
 * document's HTML: the sanitizer forbids `<button>` there (src/render/sanitize.ts), and a
 * button injected after the sanitizing pass is the page's own, not the document's.
 * A drawn diagram keeps its source in a data-attribute, so it can be copied too.
 */
export interface CodeCopy {
  /** Adds the buttons of the page that was just rendered. */
  update(): void;
}

export interface CodeCopyDeps {
  /** The element holding the rendered document. */
  root: HTMLElement;
  /** Tells the user the copy worked; absent where there is no status bar. */
  status?: (message: string) => void;
}

/** How long the button shows its "Copied" state. */
const COPIED_MS = 1200;

/** The clipboard, with the legacy API as a fallback for hosts that refuse the async one. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The async clipboard needs a secure context; the old command works anywhere,
    // but it copies the selection, so the text waits in a throw-away element.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
    return copied;
  }
}

export function createCodeCopy(deps: CodeCopyDeps): CodeCopy {
  const { root } = deps;
  let lit: HTMLButtonElement | undefined; // the one button currently showing "Copied"
  let revertTimer: ReturnType<typeof setTimeout> | undefined;

  /** Puts the button back to its quiet "Copy" state. */
  function extinguish(): void {
    if (revertTimer !== undefined) clearTimeout(revertTimer);
    revertTimer = undefined;
    if (lit) {
      delete lit.dataset.copied;
      lit.textContent = "Copy";
      lit = undefined;
    }
  }

  /** Marks the button as done for a moment; only one button is lit at a time. */
  function showCopied(button: HTMLButtonElement): void {
    if (lit !== button) extinguish();
    lit = button;
    button.dataset.copied = "";
    button.textContent = "Copied";
    revertTimer = setTimeout(extinguish, COPIED_MS);
  }

  /** The exact code of the block: a drawn diagram's source survives in its data-attribute. */
  function sourceOf(block: HTMLElement): string {
    return block.dataset.source ?? block.querySelector("code")?.textContent ?? "";
  }

  function copy(block: HTMLElement, button: HTMLButtonElement): void {
    void copyText(sourceOf(block)).then((copied) => {
      if (!copied) return;
      showCopied(button);
      deps.status?.("Copied");
    });
  }

  return {
    update() {
      for (const block of root.querySelectorAll<HTMLElement>(".code-block, .mermaid-block")) {
        if (block.querySelector(".code-copy")) continue;
        if (!block.querySelector("code") && block.dataset.source === undefined) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "code-copy";
        button.title = "Copy";
        button.setAttribute("aria-label", "Copy the code");
        button.textContent = "Copy";
        button.addEventListener("click", () => copy(block, button));
        block.append(button);
      }
    },
  };
}
