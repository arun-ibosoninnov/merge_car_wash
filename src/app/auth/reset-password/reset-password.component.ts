import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { LogoComponent } from '../../components/logo/logo.component';
import { PasswordUpdatedMessageComponent } from '../../components/password-updated-message/password-updated-message.component';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MessageService } from 'primeng/api';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, LogoComponent, PasswordUpdatedMessageComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss'
})
export class ResetPasswordComponent implements OnInit {
  passwordReset = false;
  resetForm: FormGroup;
  token: string | null = null;
  errorMessage: string | null = null;
  loading = false;
  showPassword = false;
  showConfirmPassword = false;
  
  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private messageService: MessageService
  ) {
    this.resetForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validator: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ mismatch: true });
    } else {
      if (confirmPassword) {
        confirmPassword.setErrors(null);
      }
    }
  }

  onSubmit() {
    if (this.resetForm.valid && this.token) {
      const { password } = this.resetForm.value;
      this.loading = true;
      this.authService.resetPassword(password, this.token).subscribe({
        next: () => {
          this.passwordReset = true;
          this.messageService.add({ severity: 'success', summary: 'Password reset successful', detail: 'Your password has been updated successfully.', life: 3000 });
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = err.error.message;
          this.loading = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error.message, life: 3000 });
        },
        complete: () => {
          this.loading = false;
          }
      });
    }else{
      this.errorMessage = 'Invalid url or expired';
      this.loading = false;
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Invalid url or expired', life: 3000 });
    }
  }

  get password() {
    return this.resetForm.get('password');
  }

  get confirmPassword() {
    return this.resetForm.get('confirmPassword');
  }
}
