import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { HttpClientModule } from '@angular/common/http';
import { ErrorMessageComponent } from '../error-message/error-message.component';
import { MessageService } from 'primeng/api';
import { strictEmailValidator } from '../../shared/validators/email.validator';

@Component({
  selector: 'app-forgot-password-form',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, HttpClientModule, ErrorMessageComponent],
  templateUrl: './forgot-password-form.component.html',
  styleUrl: './forgot-password-form.component.scss',
  providers: [AuthService]
})
export class ForgotPasswordFormComponent {
  forgotPasswordForm: FormGroup;
  errorMessage: string | null = null;
  emailSent: boolean = false;
  loading: boolean = false;

  constructor(
    private authService: AuthService, 
    private router: Router, 
    private messageService: MessageService,
    private formBuilder: FormBuilder
  ) {
    this.forgotPasswordForm = this.formBuilder.group({
      email: ['', [Validators.required, strictEmailValidator()]]
    });
  }

  onSubmit() {
    // Clear previous error messages
    this.errorMessage = null;
    
    // Mark all fields as touched to trigger validation display
    this.forgotPasswordForm.markAllAsTouched();
    
    if (this.forgotPasswordForm.invalid) {
      const emailControl = this.forgotPasswordForm.get('email');
      if (emailControl?.errors) {
        if (emailControl.errors['required']) {
          this.errorMessage = 'Email address is required.';
        } else if (emailControl.errors['strictEmail']) {
          this.errorMessage = emailControl.errors['strictEmail'].message;
        }
      }
      return;
    }
    
    this.loading = true;
    const email = this.forgotPasswordForm.get('email')?.value;
    
    this.authService.forgotPassword(email).subscribe({
      next: (response) => {
        this.loading = false;
        if (response.status === true) {
          this.router.navigate(['/resend-email'], { queryParams: { email: email } });
          
        } else {
          this.errorMessage = response.message || 'An unexpected error occurred.';
         
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'An error occurred. Please try again.';
        // this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'An error occurred. Please try again.', life: 3000 });
      }
    });
  }

  /**
   * Get the validation error message for the email field
   */
  getEmailErrorMessage(): string | null {
    const emailControl = this.forgotPasswordForm.get('email');
    if (emailControl?.invalid && emailControl?.touched) {
      if (emailControl.errors?.['required']) {
        return 'Email address is required.';
      } else if (emailControl.errors?.['strictEmail']) {
        return emailControl.errors['strictEmail'].message;
      }
    }
    return null;
  }

  /**
   * Check if the email field has an error and should show error styling
   */
  hasEmailError(): boolean {
    const emailControl = this.forgotPasswordForm.get('email');
    return !!(emailControl?.invalid && emailControl?.touched);
  }
}
