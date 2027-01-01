import { isPlatformServer } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { map, take } from 'rxjs/operators';
import { AuthService } from '../../shared/services/auth.service';

const resolveAuthOrRedirect = () => {
  // The login is stored in the browser. The server renders nothing here, so that
  // a reload does not show the login page to someone who is logged in.
  if (isPlatformServer(inject(PLATFORM_ID))) {
    return false;
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  authService.autoLogin();

  return authService.user.pipe(
    take(1),
    map((user): boolean | UrlTree => user ? true : router.createUrlTree(['/lobby/login']))
  );
};

export const authGuard: CanActivateFn = () => resolveAuthOrRedirect();

export const authChildGuard: CanActivateChildFn = () => resolveAuthOrRedirect();

