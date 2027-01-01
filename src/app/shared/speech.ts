import { environment } from '../../environments/environment';

export const SPEEDS = [
  { label: 'Slow', rate: 0.8 },
  { label: 'Normal', rate: 1 },
  { label: 'Fast', rate: 1.2 },
] as const;

export const NO_VOICE = 'This browser has no voice for this language. Microsoft Edge has natural ones.';

/** How texts are read aloud. Kept in this browser, because every browser has its own voices. */
interface SpeechSettings {
  rate: number;
  /** The chosen voice of each language, such as en */
  voices: Record<string, string>;
}

const KEY = 'speech';
const NATURAL = /natural|neural|premium|enhanced|siri/i;

const baseOf = (language: string) => language.toLowerCase().split(/[-_]/)[0];

export const isNatural = (voice: SpeechSynthesisVoice) => NATURAL.test(voice.name);

export const regionOf = (voice: SpeechSynthesisVoice) => voice.lang.split(/[-_]/)[1]?.toUpperCase() ?? '';

/** "Ava" for "Microsoft Ava Online (Natural) - English (United States)" */
export const nameOf = (voice: SpeechSynthesisVoice) =>
  voice.name.replace(/^Microsoft (.+?)(?: Online)?(?: \(Natural\))? - .*$/, '$1');

export function speechSettings(): SpeechSettings {
  const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
  return { rate: 1, voices: {}, ...JSON.parse(saved ?? '{}') };
}

export function saveRate(rate: number) {
  localStorage.setItem(KEY, JSON.stringify({ ...speechSettings(), rate }));
}

export function saveVoice(language: string, voice: string) {
  const settings = speechSettings();
  settings.voices[baseOf(language)] = voice;
  localStorage.setItem(KEY, JSON.stringify(settings));
}

/** The voices of a language, the best one first. Browsers load them late, so there may be none at first. */
export function voicesFor(language: string): SpeechSynthesisVoice[] {
  const base = baseOf(language);
  // The United States for English, Germany for German
  const region = new Intl.Locale(base).maximize().region;
  const quality = (voice: SpeechSynthesisVoice) =>
    (isNatural(voice) ? 4 : voice.name.startsWith('Google') ? 2 : 0) + (regionOf(voice) === region ? 1 : 0);
  return window.speechSynthesis.getVoices()
    .filter((voice) => baseOf(voice.lang) === base)
    .sort((a, b) => quality(b) - quality(a));
}

/** The voice that the user chose for a language, or else the best one. */
export function voiceFor(language: string): SpeechSynthesisVoice | undefined {
  const voices = voicesFor(language);
  const chosen = speechSettings().voices[baseOf(language)];
  return voices.find((voice) => voice.voiceURI === chosen) ?? voices[0];
}

/**
 * Prepares a text to be read aloud. Returns null if the browser has voices, but none for the language: it would read
 * English with a Turkish voice, for example.
 */
export function utteranceOf(text: string, language = environment.defaultSpeechLanguage): SpeechSynthesisUtterance | null {
  const voice = voiceFor(language);
  if (!voice && window.speechSynthesis.getVoices().length) {
    return null;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice ?? null;
  utterance.lang = voice?.lang ?? language;
  utterance.rate = speechSettings().rate;
  return utterance;
}
