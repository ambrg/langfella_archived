import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const fill = () => component.form.setValue({ email: 'reader@example.com', password: 'long enough' });
  const alertText = () => fixture.nativeElement.querySelector('[role="alert"]')?.textContent;

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(alertText()).toBeUndefined();
  });

  it('should open the app after logging in', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    authService.login.and.returnValue(of({}));
    fill();
    component.submit();

    expect(authService.login).toHaveBeenCalledOnceWith('reader@example.com', 'long enough');
    expect(navigate).toHaveBeenCalledOnceWith(['/app']);
  });

  it('should explain what is missing, but only after the first try', () => {
    expect(fixture.nativeElement.querySelector('.error')).toBeNull();
    fixture.nativeElement.querySelector('.button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.error').length).toBe(2);
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('should show why the request failed and clear it on the next try', () => {
    authService.login.and.returnValue(throwError(() => 'Wrong email or password'));
    fill();
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBe('Wrong email or password');

    authService.login.and.returnValue(of());
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBeUndefined();
  });
});
