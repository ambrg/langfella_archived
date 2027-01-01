import { example, reviewDay } from './word-text';

describe('example', () => {
  const of = (text: string, ...sentences: string[]) =>
    example({ text, exampleSentences: sentences.map((sentence) => ({ text: sentence })) });

  it('should divide the newest sentence at the word', () => {
    expect(of('bank', 'I went to the bank.', 'The Bank is closed.')).toEqual({ before: 'The ', word: 'Bank', after: ' is closed.' });
  });

  it('should only look for whole words', () => {
    expect(of('he', 'There he is.')).toEqual({ before: 'There ', word: 'he', after: ' is.' });
  });

  it('should find another form of the word', () => {
    const word = { text: 'story', otherForms: ['stories'], exampleSentences: [{ text: 'She told stories.' }] };
    expect(example(word)).toEqual({ before: 'She told ', word: 'stories', after: '.' });
  });

  it('should not read special characters in the text as a pattern', () => {
    expect(of('run. Stop', 'We run. Stop it.')?.word).toBe('run. Stop');
  });

  it('should ignore a word without a real sentence', () => {
    expect(of('fox', 'fox')).toBeNull();
    expect(of('fox')).toBeNull();
  });
});

describe('reviewDay', () => {
  it('should count calendar days', () => {
    const lateEvening = new Date(2027, 0, 30, 23, 50);
    expect(reviewDay('2027-01-31', lateEvening)).toBe('tomorrow');
    expect(reviewDay('2027-02-02', lateEvening)).toBe('in 3 days');
  });
});
