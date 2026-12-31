export interface UserWord {
    text?: string;
    sourceLanguageCode?: string;
    targetLanguageCode?: string;
    translations?: string[];
    exampleSentence?: string;
  }

  export interface TranslationResult {
    translation: string;
  }
