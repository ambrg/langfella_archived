import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';

import { TranslationService } from '../../../shared/services/translations.service';
import { Word } from '../../../shared/models/articles';
import { WordsService } from '../../../shared/services/words.service';
import { ChapterComponent } from './chapter.component';

describe('ChapterComponent', () => {
  let fixture: ComponentFixture<ChapterComponent>;
  let component: ChapterComponent;
  let element: HTMLElement;
  let getTranslation: jasmine.Spy;
  const savedWords: Word[] = [
    { text: 'Quick', sourceLanguageCode: 'en', familiarity: 'NEW' },
    { text: 'animal', sourceLanguageCode: 'en', familiarity: 'FAMILIAR' },
    { text: 'brown', sourceLanguageCode: 'en', familiarity: 'KNOWN' },
    { text: 'said', sourceLanguageCode: 'de', familiarity: 'NEW' },
  ];

  beforeEach(() => {
    getTranslation = jasmine.createSpy().and.returnValue(of([{ translation: 'tilki' }]));
    TestBed.configureTestingModule({
      imports: [ChapterComponent],
      providers: [
        { provide: TranslationService, useValue: { getTranslation } },
        { provide: WordsService, useValue: { getWords: () => of(savedWords), postWord: (word: Word) => of(word) } },
      ],
    });

    fixture = TestBed.createComponent(ChapterComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    component.chapterData = {
      title: 'Chapter 1',
      wordCount: 300,
      contents: [
        { tag: 'p', content: '“Don’t run, fox!” said Cotton-tail to the quick brown animal.' },
        { tag: 'h3', content: 'Small heading' },
      ],
    };
    component.sourceLanguage = 'en';
    fixture.detectChanges();
  });

  afterEach(() => window.getSelection()?.removeAllRanges());

  const rangeOf = (text: string) => {
    const node = element.querySelector('.text')!.firstChild!;
    const range = document.createRange();
    range.setStart(node, node.textContent!.indexOf(text));
    range.setEnd(node, node.textContent!.indexOf(text) + text.length);
    return range;
  };

  const click = (x: number, y: number) => {
    document.elementFromPoint(x, y)!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail: 1 }));
    fixture.detectChanges();
  };

  const clickOn = (text: string) => {
    const rect = rangeOf(text).getBoundingClientRect();
    click(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  const select = (text: string) => {
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(rangeOf(text));
    clickOn(text);
  };

  const card = () => element.querySelector('app-translate-dialog:not(.closing) .word')?.textContent;

  it('should show the chapter with its reading time', () => {
    expect(element.querySelector('h1')!.textContent).toBe('Chapter 1');
    expect(element.querySelector('.time span')!.textContent).toBe('2 min');
    expect(element.querySelector('h2')!.textContent).toBe('Small heading');
  });

  it('should translate the word that was clicked', () => {
    clickOn('fox');
    expect(getTranslation).toHaveBeenCalledOnceWith('fox', 'en', 'tr');
    expect(card()).toBe('fox');
    expect(element.querySelectorAll('.stroke').length).toBe(1);
  });

  it('should keep apostrophes and hyphens in words', () => {
    clickOn('Don');
    expect(card()).toBe('Don’t');
    clickOn('tail');
    expect(card()).toBe('Cotton-tail');
  });

  it('should close the card on a click next to the text', () => {
    clickOn('fox');
    click(element.querySelector('.reader')!.getBoundingClientRect().left + 2, window.innerHeight - 2);
    expect(card()).toBeUndefined();
    expect(getTranslation).toHaveBeenCalledTimes(1);
  });

  it('should grow a selection to whole words', () => {
    select('ick bro');
    expect(card()).toBe('quick brown');
    // A double click on Windows also selects the space after the word
    select('said ');
    expect(card()).toBe('said');
  });

  it('should not show a late translation under the next word', () => {
    const responses = [new Subject(), new Subject()];
    getTranslation.and.returnValues(...responses);
    clickOn('fox');
    expect(element.querySelector('.save')).toBeNull();
    clickOn('quick');

    responses[0].next([{ translation: 'tilki' }]);
    fixture.detectChanges();
    expect(element.textContent).not.toContain('tilki');

    responses[1].next([{ translation: 'hızlı' }]);
    fixture.detectChanges();
    expect(element.querySelector('app-translate-dialog:last-of-type li')!.textContent).toBe('hızlı');
  });

  it('should offer a button for selections on touch screens', () => {
    const matchMedia = window.matchMedia.bind(window);
    spyOn(window, 'matchMedia').and.callFake((query) =>
      query === '(pointer: coarse)' ? { matches: true } as MediaQueryList : matchMedia(query));
    window.getSelection()!.addRange(rangeOf('quick'));
    component.onSelectionChange();
    fixture.detectChanges();
    clickOn('quick');
    expect(card()).toBeUndefined();

    element.querySelector<HTMLButtonElement>('.action')!.click();
    fixture.detectChanges();
    expect(card()).toBe('quick');
  });

  it('should explain that a selection is too long', () => {
    select('said Cotton-tail to the quick brown');
    expect(card()).toBeUndefined();
    expect(element.querySelector('[role="status"]')!.textContent).toContain('25 characters');
  });

  it('should read aloud from sentence to sentence', () => {
    const speak = spyOn(window.speechSynthesis, 'speak');
    const listen = () => element.querySelector<HTMLButtonElement>('.listen')!;
    listen().click();
    fixture.detectChanges();
    expect(speak.calls.mostRecent().args[0].text).toBe('“Don’t run, fox!” said Cotton-tail to the quick brown animal.');
    expect(listen().textContent).toContain('Stop');
    expect(element.querySelector('.text')!.classList).toContain('now');

    listen().click();
    fixture.detectChanges();
    expect(listen().textContent).toContain('Listen');
    expect(element.querySelector('.now')).toBeNull();
  });

  const underlined = (name: string) =>
    Array.from((CSS as any).highlights.get(name) ?? [], (range) => String(range));

  it('should underline saved words of this language until they are known', () => {
    expect(underlined('new-word')).toEqual(['quick']);
    expect(underlined('familiar-word')).toEqual(['animal']);
    fixture.destroy();
    expect(underlined('new-word')).toEqual([]);
  });

  it('should underline a word as soon as it is saved', () => {
    clickOn('fox');
    element.querySelector<HTMLButtonElement>('.save')!.click();
    expect(underlined('new-word')).toEqual(['fox', 'quick']);
  });

  it('should pass on the sentence around the word', () => {
    clickOn('fox');
    expect(component.picks[0].sentence).toBe('“Don’t run, fox!” said Cotton-tail to the quick brown animal.');
  });
});
