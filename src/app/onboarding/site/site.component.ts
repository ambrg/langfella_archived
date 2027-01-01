import { isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Inject, OnDestroy, PLATFORM_ID, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoBasicComponent } from '../../shared/components/logo-basic/logo-basic.component';
import { AuthService } from '../../shared/services/auth.service';
import { DEMO_WORDS, DemoWord } from './demo-words';

const CARD_WIDTH = 230;
const FIRST_WORD = 'garden';
const FIRST_WORD_DELAY_MS = 900;

/** The start page. Its sentence works like a page of a book, so visitors can try the app before they sign up. */
@Component({
  selector: 'app-site',
  standalone: true,
  imports: [LogoBasicComponent, RouterLink],
  templateUrl: './site.component.html',
  styleUrl: './site.component.scss'
})
export class SiteComponent implements AfterViewInit, OnDestroy {
  @ViewChild('passage') passage!: ElementRef<HTMLElement>;

  readonly words = DEMO_WORDS;
  picked: DemoWord | null = null;
  left = 0;
  top = 0;
  origin = '';

  private timer?: ReturnType<typeof setTimeout>;

  constructor(private authService: AuthService, @Inject(PLATFORM_ID) private platformId: object) {}

  get loggedIn(): boolean {
    return !!this.authService.user.value;
  }

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.timer = setTimeout(() => {
        const index = this.words.findIndex((word) => word.text === FIRST_WORD);
        this.pick(this.words[index], this.passage.nativeElement.querySelectorAll('button')[index]);
      }, FIRST_WORD_DELAY_MS);
    }
  }

  ngOnDestroy() {
    clearTimeout(this.timer);
  }

  pick(word: DemoWord, target: EventTarget | null) {
    clearTimeout(this.timer);
    if (word === this.picked) {
      this.picked = null;
      return;
    }

    const button = (target as HTMLElement).getBoundingClientRect();
    const passage = this.passage.nativeElement.getBoundingClientRect();
    const center = button.left + button.width / 2 - passage.left;
    this.left = Math.max(0, Math.min(center - CARD_WIDTH / 2, passage.width - CARD_WIDTH));
    this.top = button.bottom - passage.top + 10;
    this.origin = `${center - this.left}px top`;
    this.picked = word;
  }
}
