import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-payment-info-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-info-card.component.html',
  styleUrls: ['./payment-info-card.component.scss']
})
export class PaymentInfoCardComponent {
  @Input() brandIcon: string = 'assets/images/master_card.png';
  @Input() cardMask: string = 'XXX-3324';
  @Input() dateTime: string = '';
  @Input() transactionId: string = '';
  @Input() billingAddress: string = '';
  @Input() contact: string = '';

  get formattedDate(): string {
    if (!this.dateTime) return '';
    const date = new Date(this.dateTime);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}


