import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';
import { environment } from '../../../environments/environment';

/** A login that ends this soon may be over when the request arrives */
const MARGIN_MS = 5000;

/** Adds the login to API requests. When it has expired, gets a new one and repeats the request. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const token = authService.token;

  if (
    !request.url.startsWith(environment.apiBaseUrl) ||
    request.url.startsWith(`${environment.apiBaseUrl}/api/auth/`) ||
    request.headers.has('Authorization') ||
    !token
  ) {
    return next(request);
  }

  const renewAndSend = () => authService.refresh().pipe(switchMap((newToken) => next(withToken(request, newToken))));

  // Don't wait for the API to refuse it: when it refuses a large upload, it closes the connection,
  // and the browser reports a network error instead of the 401.
  if (isExpired(token)) {
    return renewAndSend();
  }

  return next(withToken(request, token)).pipe(
    catchError((error: HttpErrorResponse) =>
      error.status === 401 ? renewAndSend() : throwError(() => error)
    )
  );
};

function isExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000 < Date.now() + MARGIN_MS;
  } catch {
    // Not readable, so let the API decide
    return false;
  }
}

const withToken = (request: HttpRequest<unknown>, token: string) =>
  request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
