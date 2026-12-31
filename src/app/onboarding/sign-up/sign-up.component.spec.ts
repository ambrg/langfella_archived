import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { SignUpComponent } from './sign-up.component';

describe('SignUpComponent', () => {
  let component: SignUpComponent;
  let fixture: ComponentFixture<SignUpComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['signup']);

    await TestBed.configureTestingModule({
      imports: [SignUpComponent, NoopAnimationsModule],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SignUpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const alertText = () => fixture.nativeElement.querySelector('[role="alert"]')?.textContent;

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(alertText()).toBeUndefined();
  });

  const fill = (password: string) => {
    component.unameFormControl.setValue('Reader');
    component.emailFormControl.setValue('reader@example.com');
    component.passFormControl.setValue(password);
  };

  it('should open the app after signing up', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    authService.signup.and.returnValue(of({}));
    fill('long enough');
    component.submit();

    expect(authService.signup).toHaveBeenCalledOnceWith('reader@example.com', 'long enough', 'Reader');
    expect(navigate).toHaveBeenCalledOnceWith(['/app']);
  });

  it('should not send a password that is too short', () => {
    fill('short');
    component.submit();

    expect(authService.signup).not.toHaveBeenCalled();
  });

  it('should show why the request failed and clear it on the next try', () => {
    authService.signup.and.returnValue(throwError(() => 'Email is already registered'));
    fill('long enough');
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBe('Email is already registered');

    authService.signup.and.returnValue(of());
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBeUndefined();
  });
});
