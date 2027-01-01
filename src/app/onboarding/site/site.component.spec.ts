import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { SiteComponent } from './site.component';

describe('SiteComponent', () => {
  let fixture: ComponentFixture<SiteComponent>;

  const user = new BehaviorSubject<unknown>(null);
  const page = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { user } }],
    })
    .compileComponents();

    fixture = TestBed.createComponent(SiteComponent);
  });

  it('should translate a word by itself and then the ones that are chosen', fakeAsync(() => {
    fixture.detectChanges();
    tick(900);
    fixture.detectChanges();
    expect(page().querySelector('.translation')?.textContent).toBe('bahçe');

    const rose = Array.from(page().querySelectorAll<HTMLElement>('.word')).find((word) => word.textContent === 'rose')!;
    rose.click();
    fixture.detectChanges();
    expect(page().querySelector('.translation')?.textContent).toBe('gül');

    rose.click();
    fixture.detectChanges();
    expect(page().querySelector('.translation')).toBeNull();
  }));

  it('should lead readers who are logged in to their library', () => {
    user.next({});
    fixture.detectChanges();
    expect(page().querySelector('.hero .button')?.getAttribute('href')).toBe('/app');
    fixture.destroy();
    user.next(null);
  });
});
