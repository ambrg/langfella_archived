import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { Word } from '../../shared/models/articles';
import { TranslationResult } from '../../shared/models/word';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';
import { errorMessage } from '../../shared/services/error-message';
import { NO_VOICE, utteranceOf } from '../../shared/speech';
import { TranslationService } from '../../shared/services/translations.service';
import { WordsService } from '../../shared/services/words.service';

const WIDTH = 320;
const MARGIN = 16;
/** Room for the card with a few translations */
const HEIGHT = 300;

/** Shows the translation of a text next to it. Narrow screens show it at the bottom instead. */
@Component({
  selector: 'app-translate-dialog',
  standalone: true,
  templateUrl: './translate-dialog.component.html',
  styleUrl: './translate-dialog.component.scss',
})
export class TranslateDialogComponent implements OnInit, OnDestroy {
  @Input() text = '';
  /** The sentence the text was found in. It is saved together with the word. */
  @Input() sentence?: string;
  @Input() sourceLanguage?: string;
  /** The user's word, if the text was saved before */
  @Input() savedWord?: Word;
  /** Where the text is on the screen */
  @Input() anchor?: DOMRect;
  @Output() savedEvent = new EventEmitter<Word>();
  @Output() closingEvent = new EventEmitter<void>();

  @ViewChild('card', { static: true }) card!: ElementRef<HTMLElement>;

  /** null until the translation arrives, empty when there is none */
  translations: string[] | null = null;
  translationError = '';
  saveState: 'idle' | 'saving' | 'saved' = 'idle';
  saveError = '';
  speechError = '';
  position: Record<string, string> = {};
  above = false;

  private readonly translationConfig = APP_CONSTANTS.translation;
  private request?: Subscription;

  constructor(private translationService: TranslationService, private wordsService: WordsService) {}

  /** Without the quotation marks that were inside it, a phrase may not be in the sentence as it is */
  private get exampleSentence(): string | undefined {
    return this.sentence?.includes(this.text) ? this.sentence : undefined;
  }

  get saveLabel(): string {
    if (!this.savedWord) {
      return 'Save to Words';
    }
    return this.savedWord.text?.toLowerCase() === this.text.toLowerCase()
      ? 'Save this sentence too' : `Save this sentence to “${this.savedWord.text}”`;
  }

  ngOnInit() {
    const sentences = this.savedWord?.exampleSentences?.map((sentence) => sentence.text);
    if (sentences && (!this.exampleSentence || sentences.includes(this.exampleSentence))) {
      this.saveState = 'saved';
    }
    this.place();
    this.translate();
    this.card.nativeElement.focus({ preventScroll: true });
  }

  ngOnDestroy() {
    this.request?.unsubscribe();
  }

  @HostListener('document:keydown.escape')
  close() {
    this.closingEvent.emit();
  }

  private place() {
    if (!this.anchor) {
      return;
    }
    const { left, top, bottom, width } = this.anchor;
    const center = left + width / 2;
    const x = Math.max(MARGIN, Math.min(center - WIDTH / 2, window.innerWidth - WIDTH - MARGIN));
    this.above = window.innerHeight - bottom < HEIGHT && top > window.innerHeight - bottom;
    this.position = {
      left: `${x}px`,
      top: this.above ? 'auto' : `${bottom + 12}px`,
      bottom: this.above ? `${window.innerHeight - top + 12}px` : 'auto',
      // The card grows out of the word
      'transform-origin': `${center - x}px ${this.above ? 'bottom' : 'top'}`,
    };
  }

  translate() {
    this.translationError = '';
    this.request = this.translationService
      .getTranslation(this.text, this.sourceLanguage ?? '', this.translationConfig.targetLanguageCode)
      .subscribe({
        next: (results: TranslationResult[]) => {
          this.translations = [...new Set(results.map((result) => result.translation))];
        },
        error: (err) => {
          this.translationError = errorMessage(err);
        },
      });
  }

  speakText() {
    window.speechSynthesis.cancel();
    const utterance = utteranceOf(this.text, this.sourceLanguage);
    this.speechError = utterance ? '' : NO_VOICE;
    if (utterance) {
      window.speechSynthesis.speak(utterance);
    }
  }

  save() {
    if (!this.translations?.length || this.saveState !== 'idle') {
      return;
    }
    this.saveState = 'saving';
    this.saveError = '';

    // A saved word gets the sentence, also if it stands there in another form
    const request = this.savedWord?.id && this.exampleSentence
      ? this.wordsService.addSentence(this.savedWord.id, this.exampleSentence)
      : this.wordsService.postWord({
        text: this.text,
        sourceLanguageCode: this.sourceLanguage,
        targetLanguageCode: this.translationConfig.targetLanguageCode,
        translations: this.translations,
        exampleSentence: this.exampleSentence,
      });
    request.subscribe({
      next: (word: Word) => {
        this.saveState = 'saved';
        this.savedEvent.emit(word);
      },
      error: (err) => {
        this.saveState = 'idle';
        this.saveError = errorMessage(err);
      },
    });
  }
}
