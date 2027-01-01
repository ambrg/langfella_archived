import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { of } from 'rxjs';

import { ChapterComponent } from './chapter.component';
import { TranslationService } from '../../../shared/services/translations.service';
import { WordsService } from '../../../shared/services/words.service';

describe('ChapterComponent audio', () => {
  let fixture: ComponentFixture<ChapterComponent>;
  let component: ChapterComponent;
  let queue: SpeechSynthesisUtterance[];
  let spoken: string[];
  let paused: boolean;

  // Finishes the current sentence, like the browser does when it has been read out
  const endSentence = () => queue.shift()?.onend?.({} as SpeechSynthesisEvent);
  const buttonText = () => fixture.nativeElement.querySelector('.listen').textContent;

  beforeEach(() => {
    queue = [];
    spoken = [];
    paused = false;

    // Same rules as the browser: nothing in the queue is read out while it's paused
    spyOn(window.speechSynthesis, 'speak').and.callFake((utterance) => {
      queue.push(utterance);
      if (!paused && queue.length === 1) {
        spoken.push(utterance.text);
      }
    });
    spyOn(window.speechSynthesis, 'getVoices').and.returnValue([]);
    spyOn(window.speechSynthesis, 'pause').and.callFake(() => { paused = true; });
    spyOn(window.speechSynthesis, 'cancel').and.callFake(() => {
      // Worst case: the browser reports a cancelled sentence as finished
      const cancelled = queue;
      queue = [];
      cancelled.forEach((utterance) => utterance.onend?.({} as SpeechSynthesisEvent));
    });

    TestBed.configureTestingModule({
      imports: [ChapterComponent],
      providers: [
        { provide: TranslationService, useValue: {} },
        { provide: WordsService, useValue: { getWords: () => of([]) } },
      ],
    });
    fixture = TestBed.createComponent(ChapterComponent);
    component = fixture.componentInstance;
    component.chapterData = {
      title: 'Chapter',
      contents: [{ tag: 'p', content: 'One. Two.' }, { tag: 'p', content: 'Three.' }],
    };
    fixture.detectChanges();
  });

  it('should read the whole chapter and then offer to start again', fakeAsync(() => {
    component.speakText();
    expect(buttonText()).toContain('Stop');

    for (let i = 0; i < 3; i++) {
      endSentence();
      tick(500);
    }

    expect(spoken).toEqual(['One.', 'Two.', 'Three.']);
    expect(component.playingAudio).toBeFalse();
    expect(buttonText()).toContain('Listen');
  }));

  it('should read the chapter again when started after a stop', fakeAsync(() => {
    component.speakText();
    component.stopSpeakText();
    component.speakText();

    expect(spoken).toEqual(['One.', 'One.']);
    component.stopSpeakText();
    tick(1000);
  }));

  it('should stay stopped when stopped', fakeAsync(() => {
    component.speakText();
    component.stopSpeakText();
    tick(1000);
    expect(spoken).toEqual(['One.']);

    component.speakText();
    endSentence();
    component.stopSpeakText();
    tick(1000);
    expect(spoken).toEqual(['One.', 'One.', 'Two.']);
    expect(component.playingAudio).toBeFalse();
  }));

  it('should not go on to the next paragraph when stopped at the end of one', fakeAsync(() => {
    component.speakText();
    endSentence();
    tick(500);
    endSentence(); // "Two." is the last sentence of the first paragraph
    tick(100);
    component.stopSpeakText();
    tick(1000);
    fixture.detectChanges();

    expect(component.playingAudio).toBeFalse();
    expect(buttonText()).toContain('Listen');
    expect(component.currentSectionIndex).toBeNull();
  }));

  it('should read whole sentences and leave out lines of signs', fakeAsync(() => {
    component.chapterData = {
      contents: [
        { tag: 'p', content: '“Who is it?” asked Mr. Holmes; he waited. Nobody came.' },
        { tag: 'p', content: '* * *' },
        { tag: 'p', content: 'The end.' },
      ],
    };
    fixture.detectChanges();
    component.speakText();
    for (let i = 0; i < 3; i++) {
      endSentence();
      tick(500);
    }

    expect(spoken).toEqual(['“Who is it?” asked Mr. Holmes; he waited.', 'Nobody came.', 'The end.']);
  }));

  it('should repeat the current sentence with a new voice and go on', fakeAsync(() => {
    component.speakText();
    endSentence();
    component.onVoiceChanged();
    endSentence();
    tick(500);

    expect(spoken).toEqual(['One.', 'Two.', 'Two.', 'Three.']);
    component.stopSpeakText();
  }));

  it('should give a sample of a new voice without starting to read', () => {
    component.onVoiceChanged();
    expect(spoken).toEqual(['Chapter']);
    expect(component.playingAudio).toBeFalse();
  });

  it('should say when there is no voice for the language', () => {
    (window.speechSynthesis.getVoices as jasmine.Spy).and.returnValue([{ name: 'Tolga', lang: 'tr-TR' }]);
    component.speakText();
    fixture.detectChanges();

    expect(spoken).toEqual([]);
    expect(component.playingAudio).toBeFalse();
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('no voice for this language');
    fixture.destroy();
  });

  it('should not keep reading after leaving the chapter', fakeAsync(() => {
    component.speakText();
    endSentence();
    fixture.destroy();
    tick(1000);

    expect(spoken).toEqual(['One.', 'Two.']);
  }));
});
