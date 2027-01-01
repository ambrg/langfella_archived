import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { LastRead, getLastRead } from '../../shared/last-read';
import { Article } from '../../shared/models/articles';
import { ArticleService } from '../../shared/services/articles.service';
import { AuthService } from '../../shared/services/auth.service';
import { errorMessage } from '../../shared/services/error-message';
import { ImportArticlesComponent } from '../import-articles/import-articles.component';
import { ReadingListItemComponent } from '../reading-list-item/reading-list-item.component';

@Component({
  selector: 'app-main-screen',
  standalone: true,
  imports: [ReadingListItemComponent, ImportArticlesComponent, RouterLink],
  templateUrl: './main-screen.component.html',
  styleUrl: './main-screen.component.scss',
})
export class MainScreenComponent implements OnInit {
  showImportArticle = false;
  articlesLibrary: Article[] = [];
  importedArticles: Article[] = [];
  continueReading: (LastRead & { book: Article }) | null = null;
  loading = false;
  error = '';

  constructor(private articleService: ArticleService, private authService: AuthService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    forkJoin({
      library: this.articleService.getArticles(),
      imported: this.articleService.getImportedArciles(),
    })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: ({ library, imported }) => {
          this.articlesLibrary = library;
          this.importedArticles = imported;
          this.continueReading = this.findLastRead();
        },
        error: (err) => (this.error = errorMessage(err)),
      });
  }

  private findLastRead() {
    const place = getLastRead(this.authService.user.value?.userId);
    const book = [...this.articlesLibrary, ...this.importedArticles]
      .find((article) => String(article.id) === place?.bookId);
    return place && book ? { ...place, book } : null;
  }
}
