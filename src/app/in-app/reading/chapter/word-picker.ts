// A word may contain apostrophes and hyphens: "don't", "Cotton-tail"
const WORD = /[\p{L}\p{M}\p{N}]+(?:['’\u2011-][\p{L}\p{M}\p{N}]+)*/gu;

function wordsIn(text: string) {
  return Array.from(text.matchAll(WORD), (match) => ({
    start: match.index!,
    end: match.index! + match[0].length,
  }));
}

function textRange(startNode: Node, start: number, endNode: Node, end: number): Range {
  const range = document.createRange();
  range.setStart(startNode, start);
  range.setEnd(endNode, end);
  return range;
}

/** The word at a position on the screen, or null between words and next to the text. */
export function wordAtPoint(x: number, y: number): Range | null {
  const caret = caretAt(x, y);
  if (caret?.node.nodeType !== Node.TEXT_NODE) {
    return null;
  }

  const word = wordsIn(caret.node.textContent ?? '')
    .find(({ start, end }) => start <= caret.offset && caret.offset <= end);
  if (!word) {
    return null;
  }

  // The browser gives the nearest caret, even for a click far away from the text
  const range = textRange(caret.node, word.start, caret.node, word.end);
  const isInside = Array.from(range.getClientRects())
    .some((rect) => rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom);
  return isInside ? range : null;
}

/** Grows a selection to whole words and leaves out the spaces around them. */
export function wordsInSelection(selection: Range): Range | null {
  const { startContainer, startOffset, endContainer, endOffset } = selection;
  if (startContainer.nodeType !== Node.TEXT_NODE || endContainer.nodeType !== Node.TEXT_NODE) {
    return null;
  }

  const first = wordsIn(startContainer.textContent ?? '').find((word) => word.end > startOffset);
  const last = wordsIn(endContainer.textContent ?? '').reverse().find((word) => word.start < endOffset);
  if (!first || !last || (startContainer === endContainer && first.start > last.start)) {
    return null;
  }
  return textRange(startContainer, first.start, endContainer, last.end);
}

function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  // The standard function, which TypeScript 5.2 doesn't know yet
  const standard = (document as any).caretPositionFromPoint?.(x, y);
  if (standard) {
    return { node: standard.offsetNode, offset: standard.offset };
  }
  const range = document.caretRangeFromPoint?.(x, y);
  return range ? { node: range.startContainer, offset: range.startOffset } : null;
}

/**
 * Colours a range with the CSS rule ::highlight(name), without changing the page. Browsers that don't support it just
 * leave the colour out.
 */
export function highlight(name: 'picked' | 'spoken', range: Range | null) {
  const { CSS: css, Highlight } = window as any;
  if (!css?.highlights) {
    return;
  }
  if (range) {
    css.highlights.set(name, new Highlight(range));
  } else {
    css.highlights.delete(name);
  }
}
