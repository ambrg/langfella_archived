import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FieldComponent } from '../../shared/components/field/field.component';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, FieldComponent, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: '../form.scss'
})
export class LoginComponent {
  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  submitted = false;
  loading = false;
  error = '';

  constructor(private authService: AuthService, private router: Router) {}

  submit() {
    this.submitted = true;
    this.error = '';
    if (this.form.invalid || this.loading) {
      return;
    }

    this.loading = true;
    const { email, password } = this.form.getRawValue();
    this.authService.login(email, password).subscribe({
      next: () => this.router.navigate(['/app']),
      error: (message: string) => {
        this.loading = false;
        this.error = message;
      },
    });
  }
}
