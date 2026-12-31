import {
  HttpClient,
  HttpErrorResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, finalize, map, shareReplay, tap, throwError } from 'rxjs';
import { User } from '../models/user';
import { errorMessage } from './error-message';
import serviceConfig from './service-config';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private resetLink = `${serviceConfig.baseUrl}/Users/resetPassword`;
  private verifyPassLink = `${serviceConfig.baseUrl}/Users/verifyPasswordReset`;
  private verifyLink = `${serviceConfig.baseUrl}/Users/verify`;
  private registerlink = `${serviceConfig.baseUrl}/api/auth/register`;
  private loginlink = `${serviceConfig.baseUrl}/api/auth/login`;
  private logoutLink = `${serviceConfig.baseUrl}/api/auth/logout`;
  private refreshLink = `${serviceConfig.baseUrl}/api/auth/refresh`;
  private refreshRequest?: Observable<string>;
  user = new BehaviorSubject<User | null>(null);

  get token(): string {
    if (typeof localStorage === 'undefined') {
      return '';
    }

    return JSON.parse(localStorage.getItem('user') || '{}')._jwt || '';
  }
  constructor(private http: HttpClient, private router: Router) {}

  logout() {
    // End the local session even if the request fails (e.g. the token has expired),
    // otherwise the user would still be logged in on this device.
    return this.http
      .post<void>(this.logoutLink, null, { withCredentials: true })
      .pipe(
        tap({
          next: () => this.clearSession(),
          error: () => this.clearSession(),
        }),
        catchError(this.rhandleError)
      );
  }

  /**
   * Gets a new token with the refresh cookie. Requests that fail at the same time share one refresh.
   * When the session is over, ends it here too and goes to the login page.
   */
  refresh(): Observable<string> {
    this.refreshRequest ??= this.http
      .post<any>(this.refreshLink, null, { withCredentials: true })
      .pipe(
        tap((response) => this.handleUser(response.email, response.userId, response.jwt)),
        map((response) => response.jwt as string),
        catchError((error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.clearSession();
            this.router.navigate(['/lobby/login']);
          }
          return throwError(() => error);
        }),
        finalize(() => (this.refreshRequest = undefined)),
        shareReplay(1)
      );
    return this.refreshRequest;
  }

  resetPassword(email: string) {
    return this.http
      .get<any>(`${this.resetLink}/${encodeURIComponent(email)}`)
      .pipe(catchError(this.rhandleError));
  }

  verifyPasswordReset(code: string, newPassword: string) {
    const payload = {
      code,
      newPassword,
    };

    return this.http
      .post<any>(this.verifyPassLink, payload)
      .pipe(catchError(this.rhandleError));
  }

  login(email: string, password: string) {
    return this.http
      .post<any>(this.loginlink, {
        email: email,
        password: password,
      }, { withCredentials: true })
      .pipe(
        catchError(this.rhandleError),
        tap((response) => {
          this.handleUser(response.email, response.userId, response.jwt);
        })
      );
  }

  signup(email: string, password: string, userName: string) {
    const payload = {
      email,
      password,
      languageCode: 'en',
      userName,
    };

    return this.http.post<any>(this.registerlink, payload, { withCredentials: true }).pipe(
      tap((response) => {
        this.handleUser(response.email, response.userId, response.jwt);
      }),
      catchError(this.rhandleError)
    );
  }

  verify(verificationCode: string) {
    return this.http
      .post<any>(this.verifyLink, { verificationCode })
      .pipe(catchError(this.rhandleError));
  }

  // loadStyle(theme?:any): void {
  // 	const head = document.getElementsByTagName('head')[0];
  // 	let themeLink = document.getElementById('theme') as HTMLLinkElement;
  //     console.log(theme)
  //     if(!theme){
  //         const style = document.createElement('link');
  //         style.id = 'theme';
  //         style.rel = 'stylesheet';
  //         style.href = `assets/css/light.css`;
  //         head.appendChild(style);
  //     }

  // 	if (themeLink) {
  // 		themeLink.href = `${theme}.css`;
  // 	} else {
  // 		const style = document.createElement('link');
  // 		style.id = 'theme';
  // 		style.rel = 'stylesheet';
  // 		style.href = `assets/css/${theme}.css`;

  // 		head.appendChild(style);
  // 	}
  // }

  autoLogin() {
    if (typeof localStorage === 'undefined') {
      return;
    }

    if (localStorage.getItem('user') == null) {
      return;
    }
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const loadedUser = new User(user.email, user.userId, user._jwt);
    if (loadedUser.userId) {
      this.user.next(loadedUser);
    }
  }

  private readonly rhandleError = (error: HttpErrorResponse) =>
    throwError(() => errorMessage(error));

  private clearSession() {
    this.user.next(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('user');
    }
  }

  private handleUser(email: string, userId: string, jwt: string) {
    const user = new User(email, userId, jwt);

    this.user.next(user);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
  }
}
