import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../services/authentication.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html'
})
export class RegisterComponent {
  formError = '';
  isSubmitting = false;
  credentials = {
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  };

  constructor(
    private authenticationService: AuthenticationService,
    private router: Router
  ) {}

  onRegisterSubmit(): void {
    this.formError = '';
    if (!this.credentials.name || !this.credentials.email ||
        !this.credentials.password || !this.credentials.confirmPassword) {
      this.formError = 'All fields are required.';
      return;
    }
    if (this.credentials.password !== this.credentials.confirmPassword) {
      this.formError = 'Passwords do not match.';
      return;
    }
    if (this.credentials.password.length < 12) {
      this.formError = 'Password must be at least 12 characters.';
      return;
    }

    this.isSubmitting = true;
    this.authenticationService.register(
      this.credentials.name,
      this.credentials.email,
      this.credentials.password
    ).subscribe({
      next: () => this.router.navigate(['/']),
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        this.formError = error.error?.error?.message
          || error.error?.message
          || 'Registration failed. Please try again.';
      },
      complete: () => {
        this.isSubmitting = false;
      }
    });
  }
}
