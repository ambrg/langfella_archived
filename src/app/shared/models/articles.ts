export interface Article {
  id?: string;
  languageCode?: string;
  level?: string;
  title?: string;
  source?: string;
  authors?: Author[];
  chapterCount?: number;
  wordCount?: number;
  uniqueWordCount?: number;
  relatedWordCount?: number;
}

export interface DetailedArticle {
  id?: string;
  /** False for the texts of the library */
  own?: boolean;
  userId?: string;
  languageCode?: string;
  title?: string;
  source?: string;
  authors?: Author[];
  chapters?: Chapter[];
  wordCount?: number;
  uniqueWordCount?: number;
  words?: Word[];
}

export interface Author {
  id?: number;
  articleId?: string;
  article?: string;
  firstName?: string;
  lastName?: string;
}

export interface Chapter {
  id?: number;
  title?: string;
  wordCount?: number;
  articleId?: string;
  contents?: Content[];
}

export interface Content {
  id?: number;
  tag?: string;
  content?: string;
}

export interface Word {
  id?: string;
  userId?: string;
  text?: string;
  /** The same word as it may also stand in a text, such as "gardens" for "garden" */
  otherForms?: string[];
  sourceLanguageCode?: string;
  targetLanguageCode?: string;
  familiarity?: 'NEW' | 'FAMILIAR' | 'KNOWN';
  /** Whether the word should be reviewed today */
  due?: boolean;
  /** The day of the next review, such as 2027-01-31. Missing if the word was never reviewed. */
  nextReview?: string;
  articleId?: string;
  translations?: Translation[];
  exampleSentences?: ExampleSentence[];
}

export interface ExampleSentence {
  id?: number;
  text?: string;
  chapterId?: number;
  articleId?: string;
}

export interface Translation {
  text?: string;
}
