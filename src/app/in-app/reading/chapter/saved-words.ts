import { Word } from '../../../shared/models/articles';

const WORD = /[\p{L}\p{N}]+/gu;

const normalize = (text: string) => text.toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');

/** The saved words of a language, to find them in a text. */
export class SavedWords {
  private readonly words = new Map<string, Word>();
  private readonly otherForms = new Map<string, Word>();

  add(word: Word) {
    this.words.set(normalize(word.text ?? ''), word);
    word.otherForms?.forEach((form) => this.otherForms.set(form, word));
  }

  /** The word that was saved as this text, or else in another form: "gardens" finds "garden". */
  get(text: string): Word | undefined {
    const normalized = normalize(text);
    return this.words.get(normalized) ?? this.otherForms.get(normalized);
  }

  /** Every place where a saved word stands in these elements, by how well the user knows it. */
  find(elements: HTMLElement[]): { new: Range[]; familiar: Range[] } {
    const found = { new: [] as Range[], familiar: [] as Range[] };
    const longest = Math.max(0, ...[...this.words.keys()].map((text) => text.match(WORD)?.length ?? 0));

    for (const node of elements.map((element) => element.firstChild)) {
      const text = node?.textContent ?? '';
      const words = [...text.matchAll(WORD)];
      for (let i = 0; i < words.length; i++) {
        // The longest first, so that "give up" is found before "give"
        for (let count = Math.min(longest, words.length - i); count > 0; count--) {
          const last = words[i + count - 1];
          const start = words[i].index!;
          const end = last.index! + last[0].length;
          const saved = this.get(text.slice(start, end));
          if (!saved) {
            continue;
          }

          if (saved.familiarity !== 'KNOWN') {
            const range = document.createRange();
            range.setStart(node!, start);
            range.setEnd(node!, end);
            found[saved.familiarity === 'FAMILIAR' ? 'familiar' : 'new'].push(range);
          }
          i += count - 1;
          break;
        }
      }
    }
    return found;
  }
}
