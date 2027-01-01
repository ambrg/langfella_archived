import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { authorNames } from '../../shared/author-names';
import { Article } from '../../shared/models/articles';
import { readingTime } from '../../shared/reading-time';

/** A book on the shelf. */
@Component({
  selector: 'app-reading-list-item',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './reading-list-item.component.html',
  styleUrl: './reading-list-item.component.scss',
})
export class ReadingListItemComponent {
  @Input() article: Article = {};
  /** The title moves from the cover to the page of the book */
  opening = false;

  readonly readingTime = readingTime;

  /** Imported books are "Unabridged", which doesn't say how hard they are. */
  get level(): string | undefined {
    return /^[ABC][12]$/.test(this.article.level ?? '') ? this.article.level : undefined;
  }

  get authors(): string {
    return authorNames(this.article.authors);
  }
}
