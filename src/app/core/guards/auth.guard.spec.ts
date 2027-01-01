import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const run = (platform: string, user: object | null) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platform },
        { provide: AuthService, useValue: { user: new BehaviorSubject(user), autoLogin: () => {} } },
      ],
    });
    return TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  };

  it('lets a logged-in user in', async () => {
    expect(await firstValueFrom(run('browser', {}) as Observable<boolean>)).toBeTrue();
  });

  it('sends everyone else to the login page', async () => {
    const result = await firstValueFrom(run('browser', null) as Observable<UrlTree>);
    expect(result.toString()).toBe('/lobby/login');
  });

  it('renders nothing on the server, which does not know the login', () => {
    expect(run('server', null)).toBeFalse();
  });
});
