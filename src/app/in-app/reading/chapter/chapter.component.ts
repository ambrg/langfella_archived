import {
  AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, Input, NgZone, OnDestroy, Output,
  QueryList, ViewChild, ViewChildren,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { Chapter, Word } from '../../../shared/models/articles';
import { APP_CONSTANTS } from '../../../shared/constants/app.constants';
import { NO_VOICE, utteranceOf } from '../../../shared/speech';
import { readingTime } from '../../../shared/reading-time';
import { WordsService } from '../../../shared/services/words.service';
import { TranslateDialogComponent } from '../../translate-dialog/translate-dialog.component';
import { VoiceSettingsComponent } from '../voice-settings/voice-settings.component';
import { SavedWords } from './saved-words';
import { highlight, sentenceAround, sentencesIn, wordAtPoint, wordsInSelection } from './word-picker';

interface Pick {
  text: string;
  /** Where the text comes from, to remember it by */
  sentence?: string;
  /** The user's word, if the text was saved before */
  savedWord?: Word;
  /** Where the text is on the screen */
  anchor: DOMRect;
  /** The marker strokes behind the text, one for each line */
  strokes: { left: number; top: number; width: number; height: number }[];
}

// As long as the closing animation of the translation card
const CLOSING_MS = 160;
const NOTICE_MS = 3500;
// Between two sentences the voices make their own pause
const PARAGRAPH_PAUSE_MS = 350;
const NARROW_SCREEN = '(max-width: 640px)';

@Component({
  selector: 'app-chapter',
  standalone: true,
  imports: [TranslateDialogComponent, VoiceSettingsComponent],
  templateUrl: './chapter.component.html',
  styleUrl: './chapter.component.scss',
})
export class ChapterComponent implements AfterViewInit, OnDestroy {
  @Input() chapterData: Chapter = {};
  @Input() bookTitle?: string;
  @Input() sourceLanguage?: string;
  @Input() nextTitle?: string;
  @Output() closingEvent = new EventEmitter<void>();
  @Output() nextEvent = new EventEmitter<void>();

  @ViewChild('reader') reader!: ElementRef<HTMLElement>;
  @ViewChild('page') page!: ElementRef<HTMLElement>;
  @ViewChild('title') title!: ElementRef<HTMLElement>;
  @ViewChildren('sectionRef') sections!: QueryList<ElementRef<HTMLElement>>;

  /** Holds one pick at most. As a list, because @for then creates a new card for every pick. */
  picks: Pick[] = [];
  closing = false;
  notice = '';
  /** Touch screens have their own way to select text, so a button translates the selection */
  touchSelection = false;

  playingAudio = false;
  currentSectionIndex: number | null = null;

  private readonly translationConfig = APP_CONSTANTS.translation;
  private closingTimer?: ReturnType<typeof setTimeout>;
  private noticeTimer?: ReturnType<typeof setTimeout>;
  private nextParagraphTimer?: ReturnType<typeof setTimeout>;
  /** Starts the current sentence again */
  private repeatSentence?: () => void;
  private utterance?: SpeechSynthesisUtterance;
  private readonly savedWords = new SavedWords();
  private wordsRequest?: Subscription;
  private lastScroll = 0;
  private scrollAtPick = 0;

  constructor(private cdRef: ChangeDetectorRef, private zone: NgZone, private wordsService: WordsService) {}

  get speechLanguage(): string {
    return this.sourceLanguage || this.translationConfig.defaultSpeechLanguage;
  }

  get readingTime(): string {
    return this.chapterData.wordCount ? readingTime(this.chapterData.wordCount) : '';
  }

  ngAfterViewInit() {
    this.reader.nativeElement.focus({ preventScroll: true });
    // Browsers load their voices when somebody asks for them
    window.speechSynthesis.getVoices();
    // Scrolling only changes styles, so Angular doesn't need to check the page each time
    this.zone.runOutsideAngular(() => {
      this.reader.nativeElement.addEventListener('scroll', () => this.onScroll(), { passive: true });
    });
    this.wordsRequest = this.wordsService.getWords().subscribe({
      next: (words: Word[]) => {
        words.filter((word) => word.sourceLanguageCode === this.sourceLanguage).forEach((word) => this.savedWords.add(word));
        this.underlineSavedWords();
      },
      // The text can be read without the lines
      error: () => {},
    });
  }

  ngOnDestroy() {
    clearTimeout(this.closingTimer);
    clearTimeout(this.noticeTimer);
    this.wordsRequest?.unsubscribe();
    highlight('picked');
    highlight('new-word');
    highlight('familiar-word');
    this.cancelSpeech();
  }

  close() {
    this.closingEvent.emit();
  }

  // Picking words

  onClick(event: MouseEvent) {
    if ((event.target as Element).closest('button')) {
      return;
    }

    const selection = window.getSelection();
    // The first click of a double click has picked the word already
    if (event.detail > 1) {
      selection?.removeAllRanges();
      return;
    }
    if (selection && !selection.isCollapsed) {
      if (!this.touchSelection) {
        this.pickSelection();
      }
      return;
    }

    const word = wordAtPoint(event.clientX, event.clientY);
    if (word && this.page.nativeElement.contains(word.startContainer)) {
      this.pick(word);
    } else {
      this.closeTranslation();
    }
  }

  @HostListener('document:selectionchange')
  onSelectionChange() {
    const selection = window.getSelection();
    this.touchSelection = window.matchMedia('(pointer: coarse)').matches
      && !!selection && !selection.isCollapsed
      && this.page.nativeElement.contains(selection.anchorNode);
  }

  pickSelection() {
    const selection = window.getSelection();
    const range = selection?.rangeCount ? wordsInSelection(selection.getRangeAt(0)) : null;
    selection?.removeAllRanges();
    if (range && this.page.nativeElement.contains(range.commonAncestorContainer)) {
      this.pick(range);
    } else {
      this.closeTranslation();
    }
  }

  onSaved(word: Word) {
    this.savedWords.add(word);
    this.underlineSavedWords();
  }

  private underlineSavedWords() {
    const found = this.savedWords.find(this.sections.map((section) => section.nativeElement));
    highlight('new-word', ...found.new);
    highlight('familiar-word', ...found.familiar);
  }

  private pick(range: Range) {
    const text = range.toString().replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
    if (text.length > this.translationConfig.maxSelectionLength) {
      this.closeTranslation();
      this.showNotice(this.translationConfig.maxLengthErrorMessage);
      return;
    }

    this.stopSpeakText();
    clearTimeout(this.closingTimer);
    this.closing = false;
    this.notice = '';

    const page = this.page.nativeElement.getBoundingClientRect();
    const strokes = Array.from(range.getClientRects(), (rect) => ({
      left: rect.left - page.left, top: rect.top - page.top, width: rect.width, height: rect.height,
    }));
    this.picks = [{
      text, sentence: sentenceAround(range), savedWord: this.savedWords.get(text), anchor: range.getBoundingClientRect(), strokes,
    }];
    highlight('picked', range);
    this.scrollAtPick = this.reader.nativeElement.scrollTop;
    this.keepAboveSheet(range);
  }

  /** On narrow screens the card covers the bottom of the page. */
  private keepAboveSheet(range: Range) {
    const { bottom } = range.getBoundingClientRect();
    const visible = window.innerHeight * 0.45;
    if (window.matchMedia(NARROW_SCREEN).matches && bottom > visible) {
      this.reader.nativeElement.scrollBy({ top: bottom - visible, behavior: 'smooth' });
    }
  }

  closeTranslation() {
    if (!this.picks.length || this.closing) {
      return;
    }
    this.closing = true;
    highlight('picked');
    this.reader.nativeElement.focus({ preventScroll: true });
    this.closingTimer = setTimeout(() => {
      this.picks = [];
      this.closing = false;
    }, CLOSING_MS);
  }

  private showNotice(text: string) {
    clearTimeout(this.noticeTimer);
    this.notice = text;
    this.noticeTimer = setTimeout(() => (this.notice = ''), NOTICE_MS);
  }

  private onScroll() {
    const reader = this.reader.nativeElement;
    const { scrollTop, scrollHeight, clientHeight } = reader;
    const length = scrollHeight - clientHeight;
    reader.style.setProperty('--progress', String(length > 0 ? Math.min(1, scrollTop / length) : 0));

    // The bar gets out of the way while reading and comes back when scrolling up
    if (Math.abs(scrollTop - this.lastScroll) > 6) {
      reader.classList.toggle('bar-hidden', scrollTop > this.lastScroll && scrollTop > 120);
      this.lastScroll = scrollTop;
    }
    reader.classList.toggle('title-passed', this.title.nativeElement.getBoundingClientRect().bottom < 56);

    // The card stays where the word was, so it is wrong as soon as the page moves
    if (this.picks.length && !this.closing && Math.abs(scrollTop - this.scrollAtPick) > 24
        && !window.matchMedia(NARROW_SCREEN).matches) {
      this.zone.run(() => this.closeTranslation());
    }
  }

  // Listening

  stopSpeakText() {
    this.cancelSpeech();
    this.playingAudio = false;
    this.currentSectionIndex = null;
  }

  private cancelSpeech() {
    highlight('spoken');
    // Between two paragraphs nothing is being spoken, but the next one is already scheduled
    clearTimeout(this.nextParagraphTimer);
    if (this.utterance) {
      this.utterance.onend = null;
      this.utterance.onerror = null;
    }
    window.speechSynthesis.cancel();
  }

  /** Reads the chapter aloud, from the first paragraph on the screen. */
  speakText() {
    this.closeTranslation();
    const top = this.reader.nativeElement.getBoundingClientRect().top + 56;
    const visible = this.sections.toArray()
      .findIndex((section) => section.nativeElement.getBoundingClientRect().bottom > top);
    this.speakSection(Math.max(0, visible));
  }

  private speakSection(index: number) {
    const contents = this.chapterData.contents ?? [];
    if (index >= contents.length) {
      this.stopSpeakText();
      this.cdRef.detectChanges(); // speech events don't trigger change detection
      return;
    }

    this.playingAudio = true;
    this.currentSectionIndex = index;
    this.cdRef.detectChanges();
    const section = this.sections.get(index)!.nativeElement;
    section.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const text = contents[index].content ?? '';
    // Without the lines that only consist of signs, such as "* * *"
    const sentences = sentencesIn(text).filter(({ start, end }) => /[\p{L}\p{N}]/u.test(text.slice(start, end)));
    const speakSentence = (sentenceIndex: number) => {
      const sentence = sentences[sentenceIndex];
      if (!sentence) {
        this.nextParagraphTimer = setTimeout(() => this.speakSection(index + 1), sentences.length ? PARAGRAPH_PAUSE_MS : 0);
        return;
      }

      const range = document.createRange();
      range.setStart(section.firstChild!, sentence.start);
      range.setEnd(section.firstChild!, sentence.end);
      highlight('spoken', range);

      this.repeatSentence = () => speakSentence(sentenceIndex);
      this.speak(text.slice(sentence.start, sentence.end).trim(), () => speakSentence(sentenceIndex + 1));
    };
    speakSentence(0);
  }

  /** Continues with the new voice or speed, or gives a sample of it. */
  onVoiceChanged() {
    this.cancelSpeech();
    if (this.playingAudio) {
      this.repeatSentence?.();
    } else {
      this.speak(this.chapterData.title || 'Untitled chapter');
    }
  }

  private speak(text: string, next?: () => void) {
    const utterance = utteranceOf(text, this.speechLanguage);
    const fail = (notice: string) => {
      this.stopSpeakText();
      this.showNotice(notice);
      this.cdRef.detectChanges(); // speech events don't trigger change detection
    };
    if (!utterance) {
      fail(NO_VOICE);
      return;
    }

    this.utterance = utterance;
    utterance.onend = () => next?.();
    utterance.onerror = () => fail("This browser couldn't read the text aloud. Some voices need the internet.");
    window.speechSynthesis.speak(utterance);
  }
}
