import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { saveLastRead } from '../../shared/last-read';
import { User } from '../../shared/models/user';
import { ArticleService } from '../../shared/services/articles.service';
import { AuthService } from '../../shared/services/auth.service';
import { MainScreenComponent } from './main-screen.component';

describe('MainScreenComponent', () => {
  let fixture: ComponentFixture<MainScreenComponent>;
  let articleService: jasmine.SpyObj<ArticleService>;
  const page = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    articleService = jasmine.createSpyObj<ArticleService>('ArticleService', ['getArticles', 'getImportedArciles']);
    articleService.getArticles.and.returnValue(of([{ id: '1', title: 'Peter Rabbit', level: 'A2', wordCount: 948 }]));
    articleService.getImportedArciles.and.returnValue(of([{ id: '2', title: 'My Book', level: 'Unabridged' }]));

    TestBed.configureTestingModule({
      imports: [MainScreenComponent],
      providers: [
        provideRouter([]),
        { provide: ArticleService, useValue: articleService },
        { provide: AuthService, useValue: { user: new BehaviorSubject(new User('a@example.com', 'test-7', '')) } },
      ],
    });
    fixture = TestBed.createComponent(MainScreenComponent);
  });

  afterEach(() => {
    localStorage.removeItem('last-read-test-7');
    localStorage.removeItem('last-read-test-8');
  });

  it('should show the library and the own books', () => {
    fixture.detectChanges();

    const books = Array.from(page().querySelectorAll('app-reading-list-item'), (book) => book.textContent);
    expect(books.length).toBe(2);
    expect(books[0]).toContain('A2');
    expect(books[0]).toContain('7 min');
    // Says nothing about how hard a book is
    expect(books[1]).not.toContain('Unabridged');
    expect(page().querySelector('.continue')).toBeNull();
  });

  it('should offer to continue the chapter this reader opened last', () => {
    saveLastRead('test-7', { bookId: '2', chapter: 3, chapterTitle: 'The Storm' });
    saveLastRead('test-8', { bookId: '1', chapter: 1, chapterTitle: 'Of another reader' });
    fixture.detectChanges();

    expect(page().querySelector('.continue h1')?.textContent).toBe('The Storm');
    expect(page().querySelector('.continue a')?.getAttribute('href')).toBe('/app/read/2?chapter=3');
  });

  it('should not offer a book that is gone', () => {
    saveLastRead('test-7', { bookId: '99', chapter: 1 });
    fixture.detectChanges();
    expect(page().querySelector('.continue')).toBeNull();
  });

  it('should show an error and load again on request', () => {
    const books = articleService.getArticles();
    articleService.getArticles.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    fixture.detectChanges();
    expect(page().querySelector('[role="alert"]')).not.toBeNull();

    articleService.getArticles.and.returnValue(books);
    page().querySelector<HTMLElement>('.button')!.click();
    fixture.detectChanges();
    expect(page().querySelectorAll('app-reading-list-item').length).toBe(2);
  });

  it('should open and close the import dialog', () => {
    fixture.detectChanges();
    page().querySelector<HTMLElement>('.add')!.click();
    fixture.detectChanges();
    expect(page().querySelector('dialog')?.open).toBeTrue();

    page().querySelector('dialog')!.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(page().querySelector('dialog')).toBeNull();
  });
});
