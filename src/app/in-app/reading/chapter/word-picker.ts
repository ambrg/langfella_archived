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

// Long enough for the context, short enough for a flashcard
const MAX_SENTENCE_LENGTH = 300;
// "Mr. Holmes" and "O. Henry" are not the end of a sentence, but "said I." is
const ABBREVIATION = /(?:^|[^\p{L}\p{N}])(?:Mr|Mrs|Ms|Dr|St|Prof|[A-HJ-Z])\.\s*$/u;
// “Who is there?” asked the giant.
const GOES_ON = /^[^\p{L}\p{N}]*\p{Ll}/u;

/** Where the sentences of a text start and end. The space after a sentence belongs to it. */
export function sentencesIn(text: string) {
  // Older browsers take the whole paragraph
  const parts = Intl.Segmenter
    ? Array.from(new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text), (part) => part.segment)
    : [text];

  const sentences: { start: number; end: number }[] = [];
  let start = 0;
  let end = 0;
  parts.forEach((part, index) => {
    end += part.length;
    const next = parts[index + 1];
    if (next === undefined || !(ABBREVIATION.test(part) || GOES_ON.test(next))) {
      sentences.push({ start, end });
      start = end;
    }
  });
  return sentences;
}

/** The sentence that contains the words of a range. Leaves out the far ends of a very long one. */
export function sentenceAround({ startContainer, startOffset, endContainer, endOffset }: Range): string | undefined {
  if (startContainer !== endContainer) {
    return undefined;
  }

  const text = startContainer.textContent ?? '';
  const sentences = sentencesIn(text);
  const start = sentences.find((sentence) => sentence.end > startOffset)?.start ?? 0;
  const end = sentences.find((sentence) => sentence.end >= endOffset)?.end ?? text.length;
  if (end - start <= MAX_SENTENCE_LENGTH) {
    return text.slice(start, end).replace(/\s+/g, ' ').trim();
  }

  const middle = (startOffset + endOffset) / 2;
  const from = Math.max(start, Math.min(middle - MAX_SENTENCE_LENGTH / 2, end - MAX_SENTENCE_LENGTH));
  const to = Math.min(end, from + MAX_SENTENCE_LENGTH);
  const words = wordsIn(text).filter((word) => word.start >= from && word.end <= to);
  const first = from === start ? start : words[0].start;
  const last = to === end ? end : words[words.length - 1].end;
  const part = text.slice(first, last).replace(/\s+/g, ' ').trim();
  return (first === start ? '' : '… ') + part + (last === end ? '' : ' …');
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
 * Styles ranges with the CSS rule ::highlight(name), without changing the page. Browsers that don't support it just
 * leave the style out.
 */
export function highlight(name: 'picked' | 'spoken' | 'new-word' | 'familiar-word', ...ranges: Range[]) {
  const { CSS: css, Highlight } = window as any;
  if (!css?.highlights) {
    return;
  }
  if (ranges.length) {
    css.highlights.set(name, new Highlight(...ranges));
  } else {
    css.highlights.delete(name);
  }
}
