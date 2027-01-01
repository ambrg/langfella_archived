import { sentenceAround } from './word-picker';

describe('sentenceAround', () => {
  const around = (text: string, word: string) => {
    const node = document.createTextNode(text);
    const range = document.createRange();
    range.setStart(node, text.indexOf(word));
    range.setEnd(node, text.indexOf(word) + word.length);
    return sentenceAround(range);
  };

  it('should find the sentence in a paragraph', () => {
    const text = 'It was late. The fox ran home! Nobody saw it.';
    expect(around(text, 'late')).toBe('It was late.');
    expect(around(text, 'fox')).toBe('The fox ran home!');
    expect(around(text, 'saw')).toBe('Nobody saw it.');
  });

  it('should keep direct speech together with its speaker', () => {
    expect(around('He stopped. “Who is there?” asked the giant. It was cold.', 'asked'))
      .toBe('“Who is there?” asked the giant.');
  });

  it('should not end a sentence after an abbreviation', () => {
    expect(around('We left. I met Mr. Holmes and O. Henry there. It rained.', 'Holmes'))
      .toBe('I met Mr. Holmes and O. Henry there.');
    expect(around('“No,” said I. He left.', 'left')).toBe('He left.');
  });

  it('should take every sentence that a phrase touches', () => {
    expect(around('One came. Two left. Three stayed.', 'came. Two')).toBe('One came. Two left.');
  });

  it('should shorten a very long sentence around the word', () => {
    const text = 'word '.repeat(200) + 'fox' + ' word'.repeat(200) + '.';
    const sentence = around(text, 'fox')!;
    expect(sentence.length).toBeLessThanOrEqual(304);
    expect(sentence).toMatch(/^… word .* fox .* word …$/);

    expect(around('Fox ' + text, 'Fox')).toMatch(/^Fox word .* word …$/);
  });
});
