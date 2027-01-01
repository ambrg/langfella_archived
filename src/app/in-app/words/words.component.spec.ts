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
    wordsService = jasmine.createSpyObj<WordsService>('WordsService', ['getWords', 'deleteWord']);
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
