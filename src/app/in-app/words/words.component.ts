import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Word } from '../../shared/models/articles';
import { errorMessage } from '../../shared/services/error-message';
import { WordsService } from '../../shared/services/words.service';
import { ReviewComponent } from './review/review.component';
import { example, translations } from './word-text';

// As long as the animation of a deleted row
const LEAVING_MS = 300;

@Component({
  selector: 'app-words',
  standalone: true,
  imports: [ReviewComponent, RouterLink],
  templateUrl: './words.component.html',
  styleUrl: './words.component.scss'
})
export class WordsComponent implements OnInit {
  /** The newest word comes first */
  words: Word[] = [];
  loading = true;
  error = '';
  reviewing = false;
  leavingId?: string;

  readonly translations = translations;
  readonly example = example;

  constructor(private wordService: WordsService) {}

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
