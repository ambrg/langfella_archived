import { Word } from '../../shared/models/articles';

export function translations(word: Word): string {
  return (word.translations ?? []).map((translation) => translation.text).join(', ');
}

export interface Example {
  before: string;
  word: string;
  after: string;
}

/** The newest sentence that the word was found in, divided at the word. */
export function example(word: Word): Example | null {
  const text = word.text ?? '';
  const sentence = (word.exampleSentences ?? [])
    .map((entry) => entry.text ?? '')
    // Words that were saved before sentences were have themselves as their sentence
    .filter((entry) => entry !== text)
    .pop();
  if (!sentence) {
    return null;
  }

  // As a whole word: the "he" in "the" doesn't count
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').exec(sentence);
  return match
    ? { before: sentence.slice(0, match.index), word: match[0], after: sentence.slice(match.index + match[0].length) }
    : { before: sentence, word: '', after: '' };
}
