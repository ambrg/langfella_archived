import { nameOf, saveRate, saveVoice, speechSettings, utteranceOf, voiceFor, voicesFor } from './speech';

describe('speech', () => {
  const voice = (name: string, lang: string) => ({ name, lang, voiceURI: name }) as SpeechSynthesisVoice;
  const turkish = voice('Microsoft Tolga - Turkish (Turkey)', 'tr-TR');
  const zira = voice('Microsoft Zira - English (United States)', 'en-US');
  const google = voice('Google US English', 'en-US');
  const sonia = voice('Microsoft Sonia Online (Natural) - English (United Kingdom)', 'en-GB');
  const ava = voice('Microsoft Ava Online (Natural) - English (United States)', 'en-US');

  let available: SpeechSynthesisVoice[];

  beforeEach(() => {
    localStorage.removeItem('speech');
    available = [turkish, zira, google, sonia, ava];
    spyOn(window.speechSynthesis, 'getVoices').and.callFake(() => available);
  });

  afterEach(() => localStorage.removeItem('speech'));

  it('should put the most natural voices of the language first', () => {
    expect(voicesFor('en')).toEqual([ava, sonia, google, zira]);
    expect(voicesFor('en-US')[0]).toBe(ava);
    expect(voicesFor('tr')).toEqual([turkish]);
  });

  it('should use the chosen voice as long as the browser has it', () => {
    saveVoice('en', sonia.voiceURI);
    expect(voiceFor('en-US')).toBe(sonia);
    expect(voiceFor('tr')).toBe(turkish);

    available = [google];
    expect(voiceFor('en')).toBe(google);
  });

  it('should not read a text with a voice of another language', () => {
    available = [turkish];
    expect(utteranceOf('The end.')).toBeNull();
  });

  it('should leave the voice to the browser while the voices are not loaded', () => {
    available = [];
    saveRate(0.8);
    const utterance = utteranceOf('The end.')!;
    expect(utterance.lang).toBe('en-US');
    expect(utterance.rate).toBeCloseTo(0.8);
  });

  it('should keep the voice when the speed changes', () => {
    saveVoice('en', ava.voiceURI);
    saveRate(1.2);
    expect(speechSettings()).toEqual({ rate: 1.2, voices: { en: ava.voiceURI } });
  });

  it('should shorten the names', () => {
    expect([ava, zira, google].map(nameOf)).toEqual(['Ava', 'Zira', 'Google US English']);
    expect(nameOf(voice('Microsoft Ava Multilingual Online (Natural) - English (United States)', 'en-US'))).toBe('Ava Multilingual');
  });
});
