import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { ResendEmailAgainComponent } from '../resend-email-again/resend-email-again.component';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-resend-email-notification',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './resend-email-notification.component.html',
  styleUrl: './resend-email-notification.component.scss'
})
export class ResendEmailNotificationComponent implements OnInit, OnDestroy {
  email: string | null = null;
  loading = false;
  showComponent = true;
  successMessage: string | null = null;
  
  // Timer properties
  isOnCooldown = false;
  cooldownTimeLeft = 0;
  private cooldownTimer: any;

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.email = params['email'];
      if (!this.email) {
        this.router.navigate(['/forgot-password'], { queryParams: { email: this.email } });
      }
    });
  }

  resendEmail() {
    if (!this.email || this.isOnCooldown) {
      // Handle case where email is not available or button is on cooldown
      return;
    }

    this.loading = true;
    this.authService.forgotPassword(this.email).subscribe({
      next: (response) => {
        this.loading = false;
        
        if (response.status === true) {
          this.showComponent = false;
          this.successMessage = 'A new password reset link has been sent to your email.';
          this.messageService.add({ severity: 'success', summary: 'Password reset email sent', detail: 'We have sent the link again. Check your inbox.', life: 3000 });
          
          // Start 30-second cooldown timer
          this.startCooldownTimer();
        } else {
          this.messageService.add({ severity: 'error', summary: 'Error', detail: response.message || 'Failed to send email.', life: 3000 });
        }
      },
      error: (err) => {
        this.loading = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'An error occurred. Please try again.' });
      }
    });
  }

  startCooldownTimer() {
    this.isOnCooldown = true;
    this.cooldownTimeLeft = 30;
    
    this.cooldownTimer = setInterval(() => {
      this.cooldownTimeLeft--;
      
      if (this.cooldownTimeLeft <= 0) {
        this.isOnCooldown = false;
        this.cooldownTimeLeft = 0;
        if (this.cooldownTimer) {
          clearInterval(this.cooldownTimer);
          this.cooldownTimer = null;
        }
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    // Clean up the timer when component is destroyed
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
    }
  }
}
