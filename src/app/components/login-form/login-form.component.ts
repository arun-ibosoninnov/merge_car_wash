import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { CaptchaComponent } from '../captcha/captcha.component';
import { ErrorMessageComponent } from '../error-message/error-message.component';

@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule, CaptchaComponent, ErrorMessageComponent],
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.scss']
})
export class LoginFormComponent {
  @ViewChild(CaptchaComponent) captchaComponent!: CaptchaComponent;
  isSubmitting = false;
  emailError = '';
  passwordError = '';

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(2)]),
    rememberMe: new FormControl(false),
  });

  showPassword = false;
  showCaptcha = false;

  constructor(private router: Router, private authService: AuthService) {}

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

 

  login() {
    if (this.showCaptcha) {
      const isValid = this.captchaComponent.verifyCaptcha(this.captchaComponent.captchaInput.nativeElement.value);
      if (!isValid) {
        return;
      }
    }
    
    if (this.loginForm.invalid) {
      return;
    }
    this.isSubmitting = true;
    this.emailError = '';
    this.passwordError = '';

    this.authService.login(this.loginForm.value as any).subscribe({
      next: () => {
        this.isSubmitting = false;
      },
      error: (err) => {
        this.isSubmitting = false;
        if (err && err.message) {
          if (err.message.includes('Incorrect password')) {
            this.passwordError = 'Incorrect password';
          } else if (err.message.includes('Invalid Email')) {
            this.emailError = 'Invalid Email';
          } else {
            this.emailError = 'An unexpected error occurred.';
          }

          if (this.showCaptcha) {
            this.captchaComponent.generateCaptcha();
          }
          this.showCaptcha = true;
        } else {
          this.emailError = 'An unknown error occurred.';
        }
        console.error(err);
      },
    });
  }
}
