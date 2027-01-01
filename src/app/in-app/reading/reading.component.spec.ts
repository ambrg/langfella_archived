import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';

import { ArticleService } from '../../shared/services/articles.service';
import { Content, DetailedArticle } from '../../shared/models/articles';
import { getLastRead } from '../../shared/last-read';
import { AuthService } from '../../shared/services/auth.service';
import { WordsService } from '../../shared/services/words.service';
import { ReadingComponent } from './reading.component';

describe('ReadingComponent', () => {
  let params: BehaviorSubject<Record<string, string>>;
  let queryParams: BehaviorSubject<Record<string, string>>;
  let deleteArticle: jasmine.Spy;

  const create = (getArticle: (id: string) => Observable<DetailedArticle>) => {
    params = new BehaviorSubject<Record<string, string>>({ articleId: '1' });
    queryParams = new BehaviorSubject<Record<string, string>>({});
    deleteArticle = jasmine.createSpy().and.returnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [ReadingComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params, queryParams } },
        { provide: ArticleService, useValue: { getArticle, deleteArticle } },
        { provide: WordsService, useValue: { getWords: () => of([]) } },
        { provide: AuthService, useValue: { user: { value: { userId: 'test-7' } } } },
      ],
    });
    const fixture = TestBed.createComponent(ReadingComponent);
    fixture.detectChanges();
    return fixture;
  };

  const previews = (contents: Content[]) => {
    const fixture = create(() => of({ title: 'Book', chapters: [{ title: 'Chapter', contents }] }));
    const paragraphs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.chapter p'));
    return paragraphs.map((paragraph) => paragraph.textContent?.trim());
  };

  it('should preview the first two paragraphs once', () => {
    expect(previews([{ content: 'One.' }, { content: 'Two.' }, { content: 'Three.' }])).toEqual(['One. Two.']);
  });

  it('should preview a single paragraph', () => {
    expect(previews([{ content: 'One.' }])).toEqual(['One.']);
  });

  it('should show a chapter without contents', () => {
    expect(previews([])).toEqual([]);
  });

  it('should show the authors and the reading time', () => {
    const element: HTMLElement = create(() => of({
      title: 'Book', wordCount: 1500, authors: [{ firstName: 'Oscar', lastName: 'Wilde' }, { firstName: '', lastName: 'Aesop' }],
      chapters: [{ title: 'Chapter', wordCount: 1500 }],
    })).nativeElement;
    expect(element.querySelector('.author')!.textContent).toBe('Oscar Wilde, Aesop');
    expect(element.querySelector('.chapter_time')!.textContent).toBe('10 min');
  });

  it('should open the chapter in the address', () => {
    const fixture = create(() => of({ title: 'Book', chapters: [{ title: 'One' }, { title: 'Two' }] }));
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('app-chapter')).toBeNull();

    queryParams.next({ chapter: '1' });
    fixture.detectChanges();
    expect(element.querySelector('app-chapter h1')!.textContent).toBe('One');
    expect(element.querySelector('.next_title')!.textContent).toBe('Two');

    queryParams.next({ chapter: '2' });
    fixture.detectChanges();
    expect(element.querySelector('app-chapter h1')!.textContent).toBe('Two');
    expect(element.querySelector('.next_title')!.textContent).toBe('Back to Book');

    queryParams.next({});
    fixture.detectChanges();
    expect(element.querySelector('app-chapter')).toBeNull();
  });

  it('should show an error instead of loading forever when the book cannot be loaded', () => {
    const element: HTMLElement = create(() => throwError(() => new Error('404'))).nativeElement;
    expect(element.querySelector('.waiting')).toBeNull();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain("couldn't be loaded");
  });

  it('should clear the error when another book is opened', () => {
    const fixture = create((id) => id === '1' ? throwError(() => new Error('404')) : of({ title: 'Book' }));
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();

    params.next({ articleId: '2' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Book');
  });

  it('should delete a book of the user after asking', () => {
    const fixture = create(() => of({ id: '5', own: true, title: 'Book', chapters: [{ title: 'One' }] }));
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const press = (name: string) => {
      Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('.deletion button'))
        .find((button) => button.textContent === name)!.click();
      fixture.detectChanges();
    };

    press('Delete book');
    press('Keep it');
    press('Delete book');
    expect(deleteArticle).not.toHaveBeenCalled();

    press('Delete');
    expect(deleteArticle).toHaveBeenCalledOnceWith('5');
    expect(navigate).toHaveBeenCalledWith(['/app']);
  });

  it('should not offer to delete a text of the library', () => {
    const fixture = create(() => of({ id: '1', own: false, title: 'Book', chapters: [{ title: 'One' }] }));
    expect(fixture.nativeElement.querySelector('.deletion')).toBeNull();
  });

  it('should remember the chapter that was opened last', () => {
    create(() => of({ id: '5', title: 'Book', chapters: [{ title: 'One' }, { title: 'Two' }] }));
    expect(getLastRead('test-7')).toBeNull();

    queryParams.next({ chapter: '2' });
    queryParams.next({});
    expect(getLastRead('test-7')).toEqual({ bookId: '5', chapter: 2, chapterTitle: 'Two' });
    localStorage.removeItem('last-read-test-7');
  });
});
