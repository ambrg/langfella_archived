import { Component, EventEmitter, HostListener, Input, OnDestroy, Output } from '@angular/core';
import { NO_VOICE, SPEEDS, isNatural, nameOf, regionOf, saveRate, saveVoice, speechSettings, voiceFor, voicesFor } from '../../../shared/speech';

interface Region {
  name: string;
  voices: SpeechSynthesisVoice[];
}

/** A button that opens the choice of the voice and the speed for reading aloud. */
@Component({
  selector: 'app-voice-settings',
  standalone: true,
  templateUrl: './voice-settings.component.html',
  styleUrl: './voice-settings.component.scss',
})
export class VoiceSettingsComponent implements OnDestroy {
  @Input() language = 'en';
  @Output() changeEvent = new EventEmitter<void>();

  open = false;
  regions: Region[] = [];
  voice?: SpeechSynthesisVoice;
  rate = 1;

  readonly speeds = SPEEDS;
  readonly noVoice = NO_VOICE;
  readonly nameOf = nameOf;
  readonly isNatural = isNatural;

  private readonly load = () => {
    const names = new Intl.DisplayNames('en', { type: 'region' });
    const regions = new Map<string, SpeechSynthesisVoice[]>();
    for (const voice of voicesFor(this.language)) {
      const region = regionOf(voice);
      const name = /^[A-Z]{2}$/.test(region) ? names.of(region)! : 'Other';
      regions.set(name, [...(regions.get(name) ?? []), voice]);
    }
    this.regions = Array.from(regions, ([name, voices]) => ({ name, voices }));
    this.voice = voiceFor(this.language);
    this.rate = speechSettings().rate;
  };

  ngOnDestroy() {
    this.close();
  }

  toggle() {
    if (this.open) {
      this.close();
      return;
    }
    this.open = true;
    this.load();
    window.speechSynthesis.addEventListener('voiceschanged', this.load);
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  close() {
    this.open = false;
    window.speechSynthesis?.removeEventListener('voiceschanged', this.load);
  }

  /** The page behind would take the click for a word */
  @HostListener('click', ['$event'])
  keep(event: Event) {
    event.stopPropagation();
  }

  chooseVoice(voice: string) {
    saveVoice(this.language, voice);
    this.load();
    this.changeEvent.emit();
  }

  chooseRate(rate: number) {
    saveRate(rate);
    this.rate = rate;
    this.changeEvent.emit();
  }
}
