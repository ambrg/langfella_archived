import { example } from './word-text';

describe('example', () => {
  const of = (text: string, ...sentences: string[]) =>
    example({ text, exampleSentences: sentences.map((sentence) => ({ text: sentence })) });

  it('should divide the newest sentence at the word', () => {
    expect(of('bank', 'I went to the bank.', 'The Bank is closed.')).toEqual({ before: 'The ', word: 'Bank', after: ' is closed.' });
  });

  it('should only look for whole words', () => {
    expect(of('he', 'There he is.')).toEqual({ before: 'There ', word: 'he', after: ' is.' });
  });

  it('should not read special characters in the text as a pattern', () => {
    expect(of('run. Stop', 'We run. Stop it.')?.word).toBe('run. Stop');
  });

  it('should ignore a word without a real sentence', () => {
    expect(of('fox', 'fox')).toBeNull();
    expect(of('fox')).toBeNull();
  });
});
