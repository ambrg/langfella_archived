import { Word } from '../../shared/models/articles';

export function translations(word: Word): string {
  return (word.translations ?? []).map((translation) => translation.text).join(', ');
}

const DAY_MS = 24 * 60 * 60 * 1000;
const relativeDays = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** The day of the next review as seen from today, such as "tomorrow" or "in 3 days". */
export function reviewDay(nextReview: string, now = new Date()): string {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Without a time the date would be read as UTC. Rounded, because a day with a clock change is not 24 hours long.
  const days = Math.round((new Date(`${nextReview}T00:00`).getTime() - today.getTime()) / DAY_MS);
  return relativeDays.format(days, 'day');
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
  const find = (form: string) => {
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').exec(sentence);
  };
  const match = find(text) ?? (word.otherForms ?? []).map(find).find(Boolean);
  return match
    ? { before: sentence.slice(0, match.index), word: match[0], after: sentence.slice(match.index + match[0].length) }
    : { before: sentence, word: '', after: '' };
}
