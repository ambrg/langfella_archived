import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, catchError, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { authorNames } from '../../shared/author-names';
import { saveLastRead } from '../../shared/last-read';
import { Chapter, DetailedArticle } from '../../shared/models/articles';
import { readingTime } from '../../shared/reading-time';
import { errorMessage } from '../../shared/services/error-message';
import { ArticleService } from '../../shared/services/articles.service';
import { AuthService } from '../../shared/services/auth.service';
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
  /** The library knows the title already, so it is there before the book has arrived */
  title = '';
  error = '';
  openIndex = -1;
  /** The chapter that was opened last. Its title moves to the top of the page and back. */
  activeIndex = -1;
  deletion: 'none' | 'asking' | 'running' = 'none';
  deletionError = '';

  readonly readingTime = readingTime;
  private readonly subscriptions = new Subscription();

  constructor(
    private route: ActivatedRoute, private router: Router,
    private articleService: ArticleService, private authService: AuthService,
  ) {
    this.title = this.router.getCurrentNavigation()?.extras.state?.['title'] ?? '';
  }

  get chapter(): Chapter | undefined {
    return this.article?.chapters?.[this.openIndex];
  }

  get authors(): string {
    return authorNames(this.article?.authors);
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
    ).subscribe((article) => {
      this.article = article;
      this.title = article?.title ?? '';
      this.rememberChapter();
    }));

    this.subscriptions.add(this.route.queryParams.subscribe((params) => {
      this.openIndex = Number(params['chapter'] ?? 0) - 1;
      if (this.openIndex >= 0) {
        this.activeIndex = this.openIndex;
        this.rememberChapter();
      }
    }));
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  private rememberChapter() {
    if (this.article?.id && this.chapter) {
      saveLastRead(this.authService.user.value?.userId, {
        bookId: String(this.article.id),
        chapter: this.openIndex + 1,
        chapterTitle: this.chapter.title,
      });
    }
  }

  deleteBook() {
    this.deletion = 'running';
    this.deletionError = '';
    this.articleService.deleteArticle(this.article!.id!).subscribe({
      next: () => this.router.navigate(['/app']),
      error: (err) => {
        this.deletion = 'asking';
        this.deletionError = errorMessage(err);
      },
    });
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
