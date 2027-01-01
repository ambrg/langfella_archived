import { Word } from '../../../shared/models/articles';
import { SavedWords } from './saved-words';

describe('SavedWords', () => {
  const find = (text: string, ...words: string[]) => {
    const saved = new SavedWords();
    words.forEach((word) => saved.add({ text: word, familiarity: 'NEW' } as Word));
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    return saved.find([paragraph]).new.map(String);
  };

  it('should find whole words, whatever their case', () => {
    expect(find('The other man said: “The end.” He’s there.', 'the', 'he')).toEqual(['The', 'The', 'He']);
  });

  it('should find the other forms of a word', () => {
    const saved = new SavedWords();
    const garden = { text: 'garden', otherForms: ['gardens'], familiarity: 'NEW' } as Word;
    const gardens = { text: 'gardens', otherForms: ['garden'], familiarity: 'KNOWN' } as Word;
    const paragraph = document.createElement('p');
    paragraph.textContent = 'Gardens, a garden and a gardener.';

    saved.add(garden);
    expect(saved.find([paragraph]).new.map(String)).toEqual(['Gardens', 'garden']);
    expect(saved.get('Gardens')).toBe(garden);

    // A form that was saved itself counts as its own word
    saved.add(gardens);
    expect(saved.find([paragraph]).new.map(String)).toEqual(['garden']);
    expect(saved.get('Gardens')).toBe(gardens);
  });

  it('should prefer the longer phrase', () => {
    expect(find('Never give up, just give.', 'give', 'give up')).toEqual(['give up', 'give']);
  });

  it('should not care about the kind of apostrophe', () => {
    expect(find("I don’t know. I don't.", 'don’t')).toEqual(['don’t', "don't"]);
  });

  it('should take special characters as they are', () => {
    expect(find('What? (Who) a+b', 'a+b', '(')).toContain('a+b');
  });

  it('should find nothing without words', () => {
    expect(find('The end.')).toEqual([]);
  });
});
