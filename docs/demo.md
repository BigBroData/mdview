# Welcome to mdview

A small, fast Markdown **viewer and editor**. Open this file with `mdview docs/demo.md` and press **Ctrl+E** to edit it: the preview on the right follows your cursor.

This demo comes in two parts — follow the link to [Part B: MDX and more](demo-B.mdx), then `Alt+←` back here, to the same place.

## Everything you expect

- [x] GitHub flavoured Markdown: tables, task lists, strikethrough, autolinks
- [x] Live reload: save the file in any editor and the page updates in place
- [x] A **copy button** on every code block and diagram source
- [x] Images next to the document, `https://` images, and MDX files
- [x] Themes are plain CSS files, so you (or an agent) can write new ones
- [ ] Your idea here: see `CONTRIBUTING` in the README

| Feature           | Shortcut           |
| ----------------- | ------------------ |
| Edit / read       | `Ctrl+E`           |
| Contents panel    | `Ctrl+Shift+O`     |
| Switch theme      | `Ctrl+Shift+T`     |
| Column width      | `Ctrl+Shift+W`     |
| Search            | `Ctrl+F`           |
| Back / forward    | `Alt+←` `Alt+→`    |
| All shortcuts     | `F1`               |

## Images

A picture next to the file (this is `pic.png`, living right beside this document):

![A demo picture next to the document](pic.png)

Any `https://` image works too — like the diagram screenshot from the repository:

![A diagram screenshot from GitHub](https://raw.githubusercontent.com/BigBroData/mdview/main/docs/images/diagram.png)

And raw HTML controls the width (the repository banner, 420 px):

<img src="social-preview.png" width="420" alt="mdview repository banner">

## Code that is coloured in both panes

Every fenced block gets a **copy button** on hover — try it on the block below.

```ts
interface Note {
  title: string;
  tags?: string[];
}

// Count the words of a note.
export function words(note: Note, body: string): number {
  const count = body.split(/\s+/).filter(Boolean).length;
  return note.tags?.includes("short") ? Math.min(count, 100) : count;
}
```

```python
from dataclasses import dataclass

@dataclass
class Beacon:
    name: str
    lit: bool = True

    def signal(self) -> str:
        return f"{self.name}: {'lit' if self.lit else 'dark'}"
```

## Maths

Inline math like $e^{i\pi} + 1 = 0$ and display math:

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

## Diagrams

A Mermaid diagram is drawn in the colours of the current theme:

```mermaid
graph TD
  A[Open a file] --> B{Markdown?}
  B -- yes --> C[Render it]
  B -- no --> D[Show as text]
  C --> E[Draw diagrams and formulas]
  E --> F[Watch the file for changes]
```

```mermaid
sequenceDiagram
  participant You
  participant mdview
  You->>mdview: Ctrl+E
  mdview-->>You: editor and live preview
  You->>mdview: Ctrl+S
  mdview-->>You: saved, preview in sync
```

## Raw HTML is welcome, safely

Press <kbd>Ctrl</kbd>+<kbd>S</kbd> to save, water is H<sub>2</sub>O, and
<details>
<summary>this section folds</summary>

Scripts, styles and forms are removed before anything is shown.

</details>

## Links and the history

- An anchor inside this file: [back to the top](#welcome-to-mdview)
- An anchor in **Part B**: [demo-B.mdx, "More languages"](demo-B.mdx#more-languages)
- The next file: [Part B: MDX and more](demo-B.mdx)
- An external site: [archlinux.org](https://archlinux.org)

`Alt+←` walks back through everything you opened, `Alt+→` forward — each time to the same scroll position.

## Try the search

Press `Ctrl+F` and look for **beacon**: it appears in this file and once more in
[Part B](demo-B.mdx#more-languages). The beacon is lit.

## Editor round-trip

Press `Ctrl+E`, add a line anywhere, watch the preview follow, then `Ctrl+S`. Nothing here is
precious — this document exists to be poked at.
