import { NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild,
} from '@angular/core';
import { Word } from '../../../shared/models/articles';
import { example, translations } from '../word-text';

// As long as the animation of a card that leaves
const LEAVING_MS = 280;

export interface Answer {
  word: Word;
  known: boolean;
}

/** Goes through the words as flashcards, in random order. A card comes back until its word is known. */
@Component({
  selector: 'app-review',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './review.component.html',
  styleUrl: './review.component.scss',
})
export class ReviewComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() words: Word[] = [];
  @Output() answerEvent = new EventEmitter<Answer>();
  @Output() closingEvent = new EventEmitter<void>();

  @ViewChild('dialog') dialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('main') mainButton?: ElementRef<HTMLButtonElement>;

  /** The first card is on top */
  cards: { word: Word }[] = [];
  turned = false;
  leaving: 'known' | 'again' | null = null;

  readonly translations = translations;
  readonly example = example;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private cdRef: ChangeDetectorRef) {}

  get known(): number {
    return this.words.length - this.cards.length + (this.leaving === 'known' ? 1 : 0);
  }

  ngOnInit() {
    this.deal();
  }

  ngAfterViewInit() {
    this.dialog.nativeElement.showModal();
    this.mainButton?.nativeElement.focus();
  }

  ngOnDestroy() {
    clearTimeout(this.timer);
  }

  start() {
    this.deal();
    this.focusMainButton();
  }

  turn() {
    if (!this.turned) {
      this.turned = true;
      this.focusMainButton();
    }
  }

  next(answer: 'known' | 'again') {
    if (this.leaving) {
      return;
    }
    this.leaving = answer;
    this.answerEvent.emit({ word: this.cards[0].word, known: answer === 'known' });
    this.timer = setTimeout(() => {
      const [{ word }, ...rest] = this.cards;
      this.cards = answer === 'again' ? [...rest, { word }] : rest;
      this.leaving = null;
      this.turned = false;
      this.focusMainButton();
    }, LEAVING_MS);
  }

  private deal() {
    this.cards = this.words.map((word) => ({ word }));
    for (let i = this.cards.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[other]] = [this.cards[other], this.cards[i]];
    }
    this.turned = false;
  }

  /** So that Enter and the space bar are enough to go through the cards */
  private focusMainButton() {
    this.cdRef.detectChanges();
    this.mainButton?.nativeElement.focus();
  }
}
