import { Component, Input, OnChanges, Output, EventEmitter, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { CaptchaComponent } from '../captcha/captcha.component';
import { ErrorMessageComponent } from '../error-message/error-message.component';
import { environment } from '../../../environments/environment';
export interface SavedUser {
  profileImage: string;
  name: string;
  email: string;
  date?: string;
}

@Component({
  selector: 'app-switch-account',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule, CaptchaComponent],
  templateUrl: './switch-account.component.html',
  styleUrl: './switch-account.component.scss'
})
export class SwitchAccountComponent  {
  @Input() savedUsers: SavedUser[] = [];
  @Output() useAnotherAccount = new EventEmitter<void>();
  @ViewChild(CaptchaComponent) captchaComponent!: CaptchaComponent;
   imageUrl = environment.imageUrl;
  selectedUser: SavedUser | null = null;
  isSubmitting = false;
  passwordError = '';

  loginForm = new FormGroup({
    password: new FormControl('', [Validators.required, Validators.minLength(2)]),
  });

  showPassword = false;
  showCaptcha = false;

  constructor(private router: Router, private authService: AuthService) {}

  selectUser(user: SavedUser) {
    this.selectedUser = user;
    this.passwordError = '';
    this.showCaptcha = false;
    this.loginForm.reset();
  }

  onUseAnotherAccount() {
    this.useAnotherAccount.emit();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  login() {
    if (!this.selectedUser) {
      return;
    }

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
    this.passwordError = '';

    const credentials = {
      email: this.selectedUser.email,
      password: this.loginForm.value.password,
    };

    this.authService.login(credentials as any).subscribe({
      next: () => {
        this.isSubmitting = false;
      },
      error: (err) => {
        this.isSubmitting = false;
        if (err && err.message) {
          if (err.message.includes('Incorrect password')) {
            this.passwordError = 'Incorrect password';
          } else {
            this.passwordError = 'An unexpected error occurred.';
          }

          if (this.showCaptcha) {
            this.captchaComponent.generateCaptcha();
          }
          this.showCaptcha = true;
        } else {
          this.passwordError = 'An unknown error occurred.';
        }
        console.error(err);
      },
    });
  }
  
  goBack() {
    this.selectedUser = null;
  }
}
