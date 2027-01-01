import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FieldComponent } from '../../shared/components/field/field.component';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-sign-up',
  standalone: true,
  imports: [ReactiveFormsModule, FieldComponent, RouterLink],
  templateUrl: './sign-up.component.html',
  styleUrl: '../form.scss'
})
export class SignUpComponent {
  readonly form = new FormGroup({
    userName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(4)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', {
      nonNullable: true, validators: [Validators.required, Validators.minLength(8), Validators.maxLength(72)],
    }),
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
    const { email, password, userName } = this.form.getRawValue();
    this.authService.signup(email, password, userName).subscribe({
      next: () => this.router.navigate(['/app']),
      error: (message: string) => {
        this.loading = false;
        this.error = message;
      },
    });
  }
}
