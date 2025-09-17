import { Component, EventEmitter, Input, Output, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-payment-success-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-success-modal.component.html',
  styleUrls: ['./payment-success-modal.component.scss']
})
export class PaymentSuccessModalComponent implements OnInit, OnDestroy, OnChanges {
  @Input() isOpen: boolean = false;
  @Input() phoneNumber: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() resendLink = new EventEmitter<void>();

  // Timer for countdown
  minutes: number = 4;
  seconds: number = 59;
  private timerInterval?: any;

  ngOnInit() {
    if (this.isOpen) {
      this.startTimer();
    }
  }

  ngOnDestroy() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (this.isOpen) {
      this.startTimer();
    } else {
      this.stopTimer();
    }
  }

  private startTimer() {
    this.stopTimer(); // Clear any existing timer
    this.minutes = 4;
    this.seconds = 59;
    
    this.timerInterval = setInterval(() => {
      if (this.seconds > 0) {
        this.seconds--;
      } else if (this.minutes > 0) {
        this.minutes--;
        this.seconds = 59;
      } else {
        this.stopTimer();
      }
    }, 1000);
  }

  private stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  onBackdropClick(event: MouseEvent): void {
    const targetElement = event.target as HTMLElement;
    if (targetElement.classList.contains('payment-success-overlay')) {
      this.onClose();
    }
  }

  onClose(): void {
    this.stopTimer();
    this.close.emit();
  }

  onCancelPayment(): void {
    this.stopTimer();
    this.close.emit();
  }

  onResendLink(): void {
    this.resendLink.emit();
    this.startTimer(); // Restart timer
  }

  get formattedMinutes(): string {
    return this.minutes.toString().padStart(2, '0');
  }

  get formattedSeconds(): string {
    return this.seconds.toString().padStart(2, '0');
  }
}
