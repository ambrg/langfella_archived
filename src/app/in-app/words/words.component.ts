import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, concatMap, finalize } from 'rxjs';
import { Word } from '../../shared/models/articles';
import { errorMessage } from '../../shared/services/error-message';
import { WordsService } from '../../shared/services/words.service';
import { Answer, ReviewComponent } from './review/review.component';
import { example, reviewDay, translations } from './word-text';

// As long as the animation of a deleted row
const LEAVING_MS = 300;

@Component({
  selector: 'app-words',
  standalone: true,
  imports: [ReviewComponent, RouterLink],
  templateUrl: './words.component.html',
  styleUrl: './words.component.scss'
})
export class WordsComponent implements OnInit, OnDestroy {
  /** The newest word comes first */
  words: Word[] = [];
  loading = true;
  error = '';
  /** The cards of the open review. The answers change the words, but not which cards there are. */
  reviewing: Word[] | null = null;
  leavingId?: string;

  readonly translations = translations;
  readonly example = example;
  readonly reviewDay = reviewDay;
  private readonly answers = new Subject<Answer>();

  constructor(private wordService: WordsService) {
    // One after the other, because a word can be forgotten first and known a moment later
    this.answers.pipe(concatMap(({ word, known }) => this.wordService.reviewWord(word.id!, known).pipe(
      catchError((err) => {
        this.error = `Some answers were not saved. ${errorMessage(err)}`;
        return EMPTY;
      }),
    ))).subscribe((changed) => {
      this.words = this.words.map((word) => (word.id === changed.id ? changed : word));
    });
  }

  get due(): Word[] {
    return this.words.filter((word) => word.due);
  }

  /** The words that are reviewed next, when there are none for today */
  get next(): { count: number; day: string } | null {
    const days = this.words.flatMap((word) => (!word.due && word.nextReview) || []).sort();
    return days.length ? { count: days.filter((day) => day === days[0]).length, day: reviewDay(days[0]) } : null;
  }

  ngOnDestroy() {
    // Answers that are still waiting are sent before this ends
    this.answers.complete();
  }

  review(words: Word[]) {
    this.error = '';
    this.reviewing = words;
  }

  answer(answer: Answer) {
    this.answers.next(answer);
  }

  ngOnInit() {
    this.wordService.getWords()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (words: Word[]) => {
          this.words = [...words].sort((a, b) => Number(b.id) - Number(a.id));
        },
        error: (err) => (this.error = errorMessage(err)),
      });
  }

  deleteWord(word: Word) {
    this.error = '';
    this.wordService.deleteWord(word.id!).subscribe({
      next: () => {
        this.leavingId = word.id;
        setTimeout(() => (this.words = this.words.filter((other) => other !== word)), LEAVING_MS);
      },
      error: (err) => (this.error = errorMessage(err)),
    });
  }
}
