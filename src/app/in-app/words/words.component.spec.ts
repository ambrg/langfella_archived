import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { WordsService } from '../../shared/services/words.service';
import { WordsComponent } from './words.component';

describe('WordsComponent', () => {
  let fixture: ComponentFixture<WordsComponent>;
  let wordsService: jasmine.SpyObj<WordsService>;
  const page = () => fixture.nativeElement as HTMLElement;
  const rows = () => Array.from(page().querySelectorAll('.marked'), (word) => word.textContent);

  beforeEach(() => {
    wordsService = jasmine.createSpyObj<WordsService>('WordsService', ['getWords', 'deleteWord', 'reviewWord']);
    wordsService.getWords.and.returnValue(of([
      { id: 9, text: 'fox', translations: [{ text: 'tilki' }] },
      { id: 10, text: 'garden', translations: [{ text: 'bahçe' }, { text: 'bostan' }] },
    ]));
    TestBed.configureTestingModule({
      imports: [WordsComponent],
      providers: [provideRouter([]), { provide: WordsService, useValue: wordsService }],
    });
    fixture = TestBed.createComponent(WordsComponent);
  });

  it('should show the newest word first with all translations', () => {
    fixture.detectChanges();
    expect(rows()).toEqual(['garden', 'fox']);
    expect(page().querySelector('.translations')?.textContent).toBe('bahçe, bostan');
  });

  it('should say what to do when there are no words', () => {
    wordsService.getWords.and.returnValue(of([]));
    fixture.detectChanges();
    expect(page().textContent).toContain('When you save it, it appears here.');
    expect(page().textContent).not.toContain('Review');
  });

  const press = (name: string) => {
    Array.from(page().querySelectorAll('button')).find((button) => button.textContent?.trim() === name)!.click();
    fixture.detectChanges();
  };
  const today = new Date();
  const day = (days: number) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
  };

  it('should review only the words that are due and plan them again', fakeAsync(() => {
    wordsService.getWords.and.returnValue(of([
      { id: 9, text: 'fox', due: true }, { id: 10, text: 'garden', due: false, nextReview: day(3) },
    ]));
    wordsService.reviewWord.and.returnValue(of({ id: 9 as unknown as string, text: 'fox', due: false, nextReview: day(7) }));
    fixture.detectChanges();
    expect(page().querySelector('.next')?.textContent).toBe('Review in 3 days');

    press('Review 1 word');
    press('Show translation');
    press('I knew it');
    tick(280);
    fixture.detectChanges();

    expect(wordsService.reviewWord).toHaveBeenCalledOnceWith(9 as unknown as string, true);
    expect(page().querySelector('.count')?.textContent).toBe('1 of 1');
    expect(page().textContent).toContain('Done for today. 1 word comes back in 3 days.');
    expect(page().textContent).toContain('Practice anyway');
  }));

  it('should say so when an answer could not be saved', fakeAsync(() => {
    wordsService.getWords.and.returnValue(of([{ id: 9, text: 'fox', due: true }]));
    wordsService.reviewWord.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Not now' } })));
    fixture.detectChanges();
    press('Review 1 word');
    press('Show translation');
    press('I knew it');
    tick(280);
    fixture.detectChanges();

    expect(page().querySelector('[role="alert"]')?.textContent).toBe('Some answers were not saved. Not now');
    expect(page().textContent).toContain('Review 1 word');
  }));

  it('should remove a deleted word', fakeAsync(() => {
    wordsService.deleteWord.and.returnValue(of(null));
    fixture.detectChanges();
    page().querySelector<HTMLElement>('[aria-label="Delete garden"]')!.click();
    tick(300);
    fixture.detectChanges();

    expect(wordsService.deleteWord).toHaveBeenCalledOnceWith(10 as unknown as string);
    expect(rows()).toEqual(['fox']);
  }));

  it('should keep the word and say so when deleting fails', () => {
    wordsService.deleteWord.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Not now' } })));
    fixture.detectChanges();
    page().querySelector<HTMLElement>('.delete')!.click();
    fixture.detectChanges();

    expect(page().querySelector('[role="alert"]')?.textContent).toBe('Not now');
    expect(rows().length).toBe(2);
  });
});
