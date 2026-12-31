import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';
import { environment } from '../../../environments/environment';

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

  return next(withToken(request, token)).pipe(
    catchError((error: HttpErrorResponse) =>
      error.status === 401
        ? authService.refresh().pipe(
            switchMap((newToken) => next(withToken(request, newToken))))
        : throwError(() => error)
    )
  );
};

const withToken = (request: HttpRequest<unknown>, token: string) =>
  request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
