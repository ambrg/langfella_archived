import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { TranslationService } from '../../shared/services/translations.service';
import { WordsService } from '../../shared/services/words.service';
import { TranslateDialogComponent } from './translate-dialog.component';

describe('TranslateDialogComponent', () => {
  let translation: Observable<unknown>;
  let postWord: jasmine.Spy;
  let sentence: string;

  const create = () => {
    TestBed.configureTestingModule({
      imports: [TranslateDialogComponent],
      providers: [
        { provide: TranslationService, useValue: { getTranslation: () => translation } },
        { provide: WordsService, useValue: { postWord } },
      ],
    });
    const fixture = TestBed.createComponent(TranslateDialogComponent);
    fixture.componentInstance.text = 'fox';
    fixture.componentInstance.sentence = sentence;
    fixture.componentInstance.sourceLanguage = 'en';
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const click = (selector: string) => {
      element.querySelector<HTMLButtonElement>(selector)!.click();
      fixture.detectChanges();
    };
    return { fixture, element, click };
  };

  const failure = throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Service is down' } }));

  beforeEach(() => {
    translation = of([{ translation: 'tilki' }, { translation: 'tilki' }, { translation: 'kurnaz' }]);
    postWord = jasmine.createSpy().and.returnValue(of({}));
    sentence = 'The fox ran.';
  });

  it('should show every translation once and save the word', () => {
    const { element, click } = create();
    expect(Array.from(element.querySelectorAll('li'), (item) => item.textContent)).toEqual(['tilki', 'kurnaz']);

    click('.save');
    expect(postWord).toHaveBeenCalledOnceWith({
      text: 'fox', sourceLanguageCode: 'en', targetLanguageCode: 'tr', translations: ['tilki', 'kurnaz'],
      exampleSentence: 'The fox ran.',
    });
    expect(element.querySelector('.save')!.textContent).toContain('Saved to Words');
  });

  it('should leave out a sentence that does not contain the text as it is', () => {
    sentence = 'The “fo”x ran.';
    create().click('.save');
    expect(postWord.calls.mostRecent().args[0].exampleSentence).toBeUndefined();
  });

  it('should not offer to save a word without a translation', () => {
    translation = of([]);
    const { element } = create();
    expect(element.textContent).toContain('No translation found');
    expect(element.querySelector('.save')).toBeNull();
  });

  it('should try again after a failed translation', () => {
    translation = failure;
    const { element, click } = create();
    expect(element.textContent).toContain('Service is down');

    translation = of([{ translation: 'tilki' }]);
    click('.retry');
    expect(element.querySelector('li')!.textContent).toBe('tilki');
  });

  it('should say why a word was not saved', () => {
    postWord.and.returnValue(failure);
    const { element, click } = create();
    click('.save');
    expect(element.querySelector('[role="alert"]')!.textContent).toBe('Service is down');
    expect(element.querySelector<HTMLButtonElement>('.save')!.disabled).toBeFalse();
  });

  it('should close with the escape key', () => {
    const { fixture } = create();
    const closed = jasmine.createSpy();
    fixture.componentInstance.closingEvent.subscribe(closed);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toHaveBeenCalled();
  });
});
