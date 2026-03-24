import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  AbstractControl, FormBuilder, FormGroup,
  ReactiveFormsModule, ValidationErrors, Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { UserService } from '../../services/user.service';
import { User } from '../../models/user';
import { SignupResponse } from '../../models/auth';

// Custom Validators 

function nameValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = (control.value ?? '').toString().trim();
  if (!value) return null;
  return /^[a-zA-Z\s]+$/.test(value) ? null : { invalidName: true };
}

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password: string = group.get('password')?.value as string;
  const confirm: string  = group.get('confirmPassword')?.value as string;
  if (!password || !confirm) return null;
  return password === confirm ? null : { passwordMismatch: true };
}



@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './signup.component.html'
})
export class SignupComponent {

  readonly roles: string[] = ['Project Owner', 'Assignee'];

  form: FormGroup;
  passwordVisible: boolean        = false;
  confirmPasswordVisible: boolean = false;
  successMessage: string          = '';
  errorMessage: string            = '';

  // for image preview and Base64 storage
  imagePreview: string | null     = null;
  imageBase64: string             = '';
  imageError: string              = '';

  constructor(
    private fb: FormBuilder,
    private service: UserService,
    private router: Router
  ) {
    this.form = this.fb.group({
      name: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50),
        nameValidator
      ]],
      email: ['', [
        Validators.required,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/)
      ]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(20),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/)
      ]],
      confirmPassword: ['', Validators.required],
      role:            ['', Validators.required]
      
    }, { validators: passwordMatchValidator });
  }

  togglePassword(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  toggleConfirmPassword(): void {
    this.confirmPasswordVisible = !this.confirmPasswordVisible;
  }

  get f() { return this.form.controls; }

  showError(controlName: string): boolean {
    const c: AbstractControl | null = this.form.get(controlName);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  get passwordMismatch(): boolean {
    return !!this.form.errors?.['passwordMismatch'] &&
           !!(this.form.get('confirmPassword')?.touched ||
              this.form.get('confirmPassword')?.dirty);
  }

  // convert to Base64
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.imageError = '';

    if (!input.files || input.files.length === 0) return;

    const file: File = input.files[0];

    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.imageError = 'Please select a valid image file (JPG, PNG, GIF, etc.)';
      this.imageBase64  = '';
      this.imagePreview = null;
      return;
    }

    // Validate file size max 2MB
    const maxSizeBytes: number = 2 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      this.imageError   = 'Image size must be less than 2MB.';
      this.imageBase64  = '';
      this.imagePreview = null;
      return;
    }

    // Convert to Base64 using FileReader
    const reader: FileReader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      this.imageBase64  = reader.result as string;
      this.imagePreview = reader.result as string;  
    };
    reader.onerror = () => {
      this.imageError   = 'Failed to read image file.';
      this.imageBase64  = '';
      this.imagePreview = null;
    };
  }

  // Remove selected image
  removeImage(): void {
    this.imageBase64  = '';
    this.imagePreview = null;
    this.imageError   = '';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Validate image selected
    if (!this.imageBase64) {
      this.imageError = 'Please select a profile image.';
      return;
    }

    this.successMessage = '';
    this.errorMessage   = '';

    const data = this.form.value;

    const user: User = {
      userId:       0,
      name:         data.name as string,
      email:        data.email as string,
      password:     data.password as string,
      profileImage: this.imageBase64,    
      role:         data.role === 'Project Owner' ? 1 : 0
    };

    this.service.signup(user).subscribe({
      next: (res: SignupResponse) => {
        this.successMessage = res.message || 'Signup Successful';
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err: { error?: { message?: string } }) => {
        this.errorMessage = err?.error?.message ?? 'Signup failed';
      }
    });
  }
}