import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { LogoBasicComponent } from '../logo-basic/logo-basic.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LogoBasicComponent, RouterLink],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  readonly links = [
    { name: 'Library', path: '/app' },
    { name: 'Words', path: '/app/word' },
  ];

  constructor(private router: Router, private authService: AuthService) {}

  /** Books belong to the library, so it stays marked while one is open. */
  get current() {
    return this.links[this.router.url.startsWith('/app/word') ? 1 : 0];
  }

  logout() {
    // The session on this device ends even if the request fails
    this.authService.logout()
      .pipe(finalize(() => this.router.navigate(['/lobby/login'])))
      .subscribe({ error: () => {} });
  }
}
