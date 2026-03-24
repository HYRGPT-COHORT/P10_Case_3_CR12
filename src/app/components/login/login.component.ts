import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import { UserService } from '../../services/user.service';
import { LoginResponse } from '../../models/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html'
})
export class LoginComponent {

  passwordVisible: boolean = false;
  successMessage: string   = '';
  errorMessage: string     = '';

  constructor(
    private service: UserService,
    private router: Router
  ) {}

  togglePassword(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  login(form: NgForm): void {
    if (form.invalid) return;

    this.successMessage = '';
    this.errorMessage   = '';

    const email: string    = form.value.email as string;
    const password: string = form.value.password as string;

    this.service.login(email, password).subscribe({
      next: (res: LoginResponse) => {
        localStorage.setItem('user', JSON.stringify(res.user));
        this.successMessage = res.message || 'Login successful';

        // Role-based redirect: 1 = Owner, 0 = Assignee
        if (res.user.role === 1) {
          this.router.navigate(['/owner-dashboard']);
        } else {
          this.router.navigate(['/user-dashboard']);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.errorMessage = err?.error?.message ?? 'Invalid credentials';
      }
    });
  }
}

