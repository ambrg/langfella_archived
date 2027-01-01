import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';

import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { logout: () => throwError(() => 'No connection') } },
      ],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should mark the page that is open', () => {
    const url = spyOnProperty(TestBed.inject(Router), 'url');
    url.and.returnValue('/app/word');
    expect(component.current.name).toBe('Words');
    url.and.returnValue('/app/read/3?chapter=1');
    expect(component.current.name).toBe('Library');
  });

  it('should leave the app even if the log out request fails', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    component.logout();
    expect(navigate).toHaveBeenCalledOnceWith(['/lobby/login']);
  });
});
