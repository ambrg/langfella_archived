import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { ReviewComponent } from './review.component';

describe('ReviewComponent', () => {
  let fixture: ComponentFixture<ReviewComponent>;
  const page = () => fixture.nativeElement as HTMLElement;
  const word = () => page().querySelector('.word')?.textContent;
  const count = () => page().querySelector('.count')?.textContent;

  const press = (name: string) => {
    Array.from(page().querySelectorAll('button')).find((button) => button.textContent?.trim() === name)!.click();
    tick(280);
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(ReviewComponent);
    fixture.componentInstance.words = [
      { id: '1', text: 'fox', translations: [{ text: 'tilki' }] },
      { id: '2', text: 'garden', translations: [{ text: 'bahçe' }] },
    ];
    fixture.detectChanges();
  });

  it('should ask an unknown word again until all are known', fakeAsync(() => {
    const first = word();
    press('Show translation');
    expect(page().querySelector('.flip')!.classList).toContain('turned');
    press('Ask me again');
    expect(word()).not.toBe(first);
    expect(count()).toBe('0 of 2');

    press('Show translation');
    press('I knew it');
    expect(word()).toBe(first);
    expect(count()).toBe('1 of 2');

    press('Show translation');
    press('I knew it');
    expect(count()).toBe('2 of 2');
    expect(page().textContent).toContain('You knew every word.');

    press('Review again');
    expect(count()).toBe('0 of 2');
  }));

  it('should count one answer for a double click', fakeAsync(() => {
    const answered = spyOn(fixture.componentInstance.answerEvent, 'emit');
    press('Show translation');
    fixture.componentInstance.next('known');
    fixture.componentInstance.next('known');
    tick(280);
    fixture.detectChanges();
    expect(count()).toBe('1 of 2');
    expect(answered).toHaveBeenCalledOnceWith({ word: jasmine.any(Object), known: true });
  }));

  it('should be usable with the keyboard alone', fakeAsync(() => {
    expect(document.activeElement?.textContent).toBe('Show translation');
    press('Show translation');
    expect(document.activeElement?.textContent).toBe('I knew it');
  }));

  it('should close', () => {
    const closed = spyOn(fixture.componentInstance.closingEvent, 'emit');
    page().querySelector('dialog')!.dispatchEvent(new Event('close'));
    expect(closed).toHaveBeenCalled();
  });

  it('should show the sentence on both sides with the word marked', () => {
    fixture.componentInstance.cards = [{
      word: { text: 'fox', translations: [{ text: 'tilki' }], exampleSentences: [{ text: 'The fox ran.' }] },
    }];
    fixture.detectChanges();
    const sentences = Array.from(page().querySelectorAll('.sentence'));
    expect(sentences.map((sentence) => sentence.textContent)).toEqual(['The fox ran.', 'The fox ran.']);
    expect(sentences[0].querySelector('.marked')?.textContent).toBe('fox');
  });
});
