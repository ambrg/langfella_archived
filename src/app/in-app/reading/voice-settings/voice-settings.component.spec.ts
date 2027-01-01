import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VoiceSettingsComponent } from './voice-settings.component';

describe('VoiceSettingsComponent', () => {
  let fixture: ComponentFixture<VoiceSettingsComponent>;
  let element: HTMLElement;
  let voices: { name: string; lang: string; voiceURI: string }[];

  const toggle = () => {
    element.querySelector<HTMLButtonElement>('.toggle')!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.removeItem('speech');
    voices = ['Microsoft Sonia Online (Natural) - English (United Kingdom)|en-GB', 'Microsoft Ava Online (Natural) - English (United States)|en-US']
      .map((voice) => voice.split('|')).map(([name, lang]) => ({ name, lang, voiceURI: name }));
    spyOn(window.speechSynthesis, 'getVoices').and.callFake(() => voices as SpeechSynthesisVoice[]);
    fixture = TestBed.createComponent(VoiceSettingsComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => localStorage.removeItem('speech'));

  it('should offer the voices by country and keep the choice', () => {
    const changed = jasmine.createSpy();
    fixture.componentInstance.changeEvent.subscribe(changed);
    toggle();
    const select = element.querySelector('select')!;
    expect(Array.from(element.querySelectorAll('optgroup'), (group) => group.label)).toEqual(['United States', 'United Kingdom']);
    expect(select.selectedOptions[0].textContent).toBe('Ava');

    select.value = voices[0].voiceURI;
    select.dispatchEvent(new Event('change'));
    element.querySelector<HTMLInputElement>('.speeds input')!.click();
    expect(changed).toHaveBeenCalledTimes(2);

    toggle();
    toggle();
    expect(element.querySelector('select')!.selectedOptions[0].textContent).toBe('Sonia');
    expect(element.querySelector('.chosen')!.textContent).toContain('Slow');
  });

  it('should say where to find a voice when there is none', () => {
    voices = [{ name: 'Tolga', lang: 'tr-TR', voiceURI: 'Tolga' }];
    toggle();
    expect(element.querySelector('select')).toBeNull();
    expect(element.textContent).toContain('no voice for this language');
  });

  it('should close with a click elsewhere, but not with one inside', () => {
    toggle();
    element.querySelector<HTMLElement>('.panel')!.click();
    fixture.detectChanges();
    expect(element.querySelector('.panel')).not.toBeNull();

    document.body.click();
    fixture.detectChanges();
    expect(element.querySelector('.panel')).toBeNull();
  });
});
