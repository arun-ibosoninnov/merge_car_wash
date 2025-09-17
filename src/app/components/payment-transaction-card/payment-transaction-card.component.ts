import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentTransactionHistory } from '../../services/payment.service';

export interface PaymentLineItem { label: string; amount: string; }

@Component({
  selector: 'app-payment-transaction-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-transaction-card.component.html',
  styleUrls: ['./payment-transaction-card.component.scss']
})
export class PaymentTransactionCardComponent {
  @Input() date: string = '';
  @Input() items: PaymentLineItem[] = [];
  @Input() totalLabel: string = 'Total Amount Paid';
  @Input() totalAmount: string = '';
  @Input() downloadable: boolean = true;
  @Input() transactionData: PaymentTransactionHistory | null = null;
  @Output() downloadInvoice = new EventEmitter<PaymentTransactionHistory>();

  onDownloadInvoice(): void {
    if (this.transactionData) {
      this.downloadInvoice.emit(this.transactionData);
    }
  }
}


