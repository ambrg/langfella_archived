import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, catchError, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { Chapter, DetailedArticle } from '../../shared/models/articles';
import { readingTime } from '../../shared/reading-time';
import { ArticleService } from '../../shared/services/articles.service';
import { ChapterComponent } from './chapter/chapter.component';

/** A book with its chapters. The address says which chapter is open: ?chapter=1 is the first one. */
@Component({
  selector: 'app-reading',
  standalone: true,
  imports: [ChapterComponent, RouterLink],
  templateUrl: './reading.component.html',
  styleUrl: './reading.component.scss',
})
export class ReadingComponent implements OnInit, OnDestroy {
  article: DetailedArticle | null = null;
  error = '';
  openIndex = -1;
  /** The chapter that was opened last. Its title moves to the top of the page and back. */
  activeIndex = -1;

  readonly readingTime = readingTime;
  private readonly subscriptions = new Subscription();

  constructor(private route: ActivatedRoute, private router: Router, private articleService: ArticleService) {}

  get chapter(): Chapter | undefined {
    return this.article?.chapters?.[this.openIndex];
  }

  get authors(): string {
    return (this.article?.authors ?? [])
      .map((author) => [author.firstName, author.lastName].filter(Boolean).join(' '))
      .join(', ');
  }

  ngOnInit() {
    this.subscriptions.add(this.route.params.pipe(
      map((params) => params['articleId']),
      distinctUntilChanged(),
      tap(() => {
        this.article = null;
        this.error = '';
      }),
      switchMap((id) => this.articleService.getArticle(id).pipe(catchError(() => {
        this.error = "This book couldn't be loaded. Go back to your library and open it again.";
        return of(null);
      }))),
    ).subscribe((article) => (this.article = article)));

    this.subscriptions.add(this.route.queryParams.subscribe((params) => {
      this.openIndex = Number(params['chapter'] ?? 0) - 1;
      if (this.openIndex >= 0) {
        this.activeIndex = this.openIndex;
      }
    }));
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  preview(chapter: Chapter): string {
    return (chapter.contents ?? []).slice(0, 2).map((section) => section.content).join(' ');
  }

  openChapter(index: number) {
    this.router.navigate([], { relativeTo: this.route, queryParams: { chapter: index + 1 } });
  }

  closeChapter() {
    this.router.navigate([], { relativeTo: this.route });
  }
}
