import { Word } from '../../shared/models/articles';

export function translations(word: Word): string {
  return (word.translations ?? []).map((translation) => translation.text).join(', ');
}
