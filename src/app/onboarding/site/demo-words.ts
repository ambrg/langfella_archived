export interface DemoWord {
  text: string;
  translation: string;
  before: string;
  after: string;
}

/** The first sentence of The Nightingale and the Rose with the Turkish meaning of each word. */
const SENTENCE: [string, string][] = [
  ['“She', 'o (kadın)'], ['said', 'söyledi, dedi'], ['that', 'ki, -dığını'], ['she', 'o (kadın)'],
  ['would', '-ecekti, -erdi'], ['dance', 'dans etmek'], ['with', 'ile, birlikte'], ['me', 'beni, bana'],
  ['if', 'eğer, -se'], ['I', 'ben'], ['brought', 'getirdi'], ['her', 'ona, onun'], ['red', 'kırmızı'],
  ['roses,”', 'güller'], ['cried', 'haykırdı, bağırdı'], ['the', 'belirli tanımlık'], ['young', 'genç'],
  ['Student;', 'öğrenci'], ['“but', 'ama, fakat'], ['in', 'içinde, -de'], ['all', 'bütün, tüm'],
  ['my', 'benim'], ['garden', 'bahçe'], ['there', 'orada; there is: var'], ['is', '-dir; there is: var'],
  ['no', 'hiç, hayır'], ['red', 'kırmızı'], ['rose.”', 'gül'],
];

export const DEMO_WORDS: DemoWord[] = SENTENCE.map(([token, translation]) => {
  const [, before, text, after] = /^(\W*)(\w+)(\W*)$/.exec(token)!;
  return { text, translation, before, after };
});
