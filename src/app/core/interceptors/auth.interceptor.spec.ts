import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../shared/services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const words = `${environment.apiBaseUrl}/api/words`;
  const articles = `${environment.apiBaseUrl}/api/articles`;
  const refresh = `${environment.apiBaseUrl}/api/auth/refresh`;
  const expired = { status: 401, statusText: 'Unauthorized' };

  let http: HttpClient;
  let backend: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  const authorization = (request: TestRequest) => request.request.headers.get('Authorization');

  beforeEach(() => {
    localStorage.setItem('user', JSON.stringify({ email: 'a@b.co', userId: 1, _jwt: 'old' }));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.removeItem('user');
    backend.verify();
  });

  it('should repeat a request with a new login when the old one has expired', () => {
    let result: unknown;
    http.get(words).subscribe((response) => (result = response));

    const first = backend.expectOne(words);
    expect(authorization(first)).toBe('Bearer old');
    first.flush(null, expired);

    const refreshRequest = backend.expectOne(refresh);
    expect(refreshRequest.request.withCredentials).toBeTrue();
    refreshRequest.flush({ email: 'a@b.co', userId: 1, jwt: 'new' });

    const second = backend.expectOne(words);
    expect(authorization(second)).toBe('Bearer new');
    second.flush(['word']);

    expect(result).toEqual(['word']);
    expect(TestBed.inject(AuthService).token).toBe('new');
  });

  const login = (secondsLeft: number) => {
    const jwt = `e30.${btoa(JSON.stringify({ exp: Date.now() / 1000 + secondsLeft }))}.x`;
    localStorage.setItem('user', JSON.stringify({ email: 'a@b.co', userId: 1, _jwt: jwt }));
    return jwt;
  };

  it('should get a new login first when the old one is known to have expired', () => {
    login(-60);
    http.post(articles, 'a large book').subscribe();

    backend.expectNone(articles);
    backend.expectOne(refresh).flush({ email: 'a@b.co', userId: 1, jwt: 'new' });

    expect(authorization(backend.expectOne(articles))).toBe('Bearer new');
  });

  it('should use a login that is still valid', () => {
    const jwt = login(60);
    http.get(words).subscribe();

    expect(authorization(backend.expectOne(words))).toBe(`Bearer ${jwt}`);
  });

  it('should refresh once for requests that fail together', () => {
    http.get(words).subscribe();
    http.get(articles).subscribe();
    backend.expectOne(words).flush(null, expired);
    backend.expectOne(articles).flush(null, expired);

    backend.expectOne(refresh).flush({ email: 'a@b.co', userId: 1, jwt: 'new' });

    expect(authorization(backend.expectOne(words))).toBe('Bearer new');
    expect(authorization(backend.expectOne(articles))).toBe('Bearer new');
  });

  it('should go to the login page when the session is over', () => {
    http.get(words).subscribe({ error: () => {} });
    backend.expectOne(words).flush(null, expired);
    backend.expectOne(refresh).flush(null, expired);

    expect(localStorage.getItem('user')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/lobby/login']);
  });

  it('should stay logged in when the API is unreachable during the refresh', () => {
    http.get(words).subscribe({ error: () => {} });
    backend.expectOne(words).flush(null, expired);
    backend.expectOne(refresh).error(new ProgressEvent('error'));

    expect(TestBed.inject(AuthService).token).toBe('old');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
