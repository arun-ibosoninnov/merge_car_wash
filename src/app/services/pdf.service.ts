import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import { PaymentTransactionHistory } from './payment.service';
import { Order } from '../orders/models/order.models';

export interface InvoiceData {
  order: Order;
  transaction: PaymentTransactionHistory;
  customerInfo: {
    name: string;
    email: string;
    phone: string;
    address?: string;
  };
  businessInfo: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PdfService {

  constructor() { }

  generateInvoice(invoiceData: InvoiceData): void {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Colors
    const primaryColor = '#101123';
    const secondaryColor = '#717479';
    const accentColor = '#077258';
    const lightGray = '#F8F9FA';

    // Company Logo and Header
    doc.setFontSize(24);
    doc.setTextColor(primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('Way.com Car Wash', 20, 30);

    // Business Info
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor);
    doc.setFont('helvetica', 'normal');
    doc.text(invoiceData.businessInfo.address, 20, 40);
    doc.text(`Phone: ${invoiceData.businessInfo.phone}`, 20, 46);
    doc.text(`Email: ${invoiceData.businessInfo.email}`, 20, 52);

    // Invoice Title and Details (Right Side)
    doc.setFontSize(20);
    doc.setTextColor(primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE', pageWidth - 20, 30, { align: 'right' });

    doc.setFontSize(10);
    doc.setTextColor(secondaryColor);
    doc.setFont('helvetica', 'normal');
    doc.text(`Invoice #: ${invoiceData.transaction.payment_intent_id}`, pageWidth - 20, 40, { align: 'right' });
    doc.text(`Order ID: #${invoiceData.order.orderId}`, pageWidth - 20, 46, { align: 'right' });
    doc.text(`Date: ${this.formatDate(invoiceData.transaction.payment_date)}`, pageWidth - 20, 52, { align: 'right' });

    // Customer Information Section
    doc.setFillColor(lightGray);
    doc.rect(20, 70, pageWidth - 40, 30, 'F');

    doc.setFontSize(12);
    doc.setTextColor(primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('BILL TO:', 25, 80);

    doc.setFontSize(10);
    doc.setTextColor(primaryColor);
    doc.setFont('helvetica', 'normal');
    doc.text(invoiceData.customerInfo.name, 25, 88);
    doc.text(invoiceData.customerInfo.email, 25, 94);
    doc.text(invoiceData.customerInfo.phone, 25, 100);
    if (invoiceData.customerInfo.address) {
      doc.text(invoiceData.customerInfo.address, 25, 106);
    }

    // Services Table Header
    const tableStartY = 120;
    doc.setFillColor(accentColor);
    doc.rect(20, tableStartY, pageWidth - 40, 12, 'F');

    doc.setFontSize(10);
    doc.setTextColor('white');
    doc.setFont('helvetica', 'bold');
    doc.text('DESCRIPTION', 25, tableStartY + 8);
    doc.text('AMOUNT', pageWidth - 25, tableStartY + 8, { align: 'right' });

    // Services Table Content
    let currentY = tableStartY + 20;
    doc.setTextColor(primaryColor);
    doc.setFont('helvetica', 'normal');

    // Main service
    doc.text(invoiceData.transaction.package_name || 'Car Wash Service', 25, currentY);
    const serviceAmount = this.formatAmountCents(invoiceData.transaction.amount);
    doc.text(serviceAmount, pageWidth - 25, currentY, { align: 'right' });
    currentY += 8;

    // Voucher discount (if applicable)
    if (invoiceData.transaction.voucher_code && invoiceData.transaction.discount) {
      doc.text(`Voucher Discount (${invoiceData.transaction.voucher_code})`, 25, currentY);
      const discountAmount = `- ${this.formatAmountCents(invoiceData.transaction.discount)}`;
      doc.text(discountAmount, pageWidth - 25, currentY, { align: 'right' });
      currentY += 8;
    }

    // Taxes and Fees
    doc.text('Taxes + Fees', 25, currentY);
    doc.text('$0.00', pageWidth - 25, currentY, { align: 'right' });
    currentY += 8;

    // Subtotal line
    doc.setLineWidth(0.5);
    doc.setDrawColor(secondaryColor);
    doc.line(25, currentY + 2, pageWidth - 25, currentY + 2);
    currentY += 10;

    // Total
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('TOTAL', 25, currentY);
    doc.text(serviceAmount, pageWidth - 25, currentY, { align: 'right' });

    // Payment Information Section
    currentY += 25;
    doc.setFontSize(12);
    doc.setTextColor(primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('PAYMENT INFORMATION', 25, currentY);

    currentY += 10;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Payment Method: Credit Card (XXX-3324)`, 25, currentY);
    currentY += 6;
    doc.text(`Transaction ID: ${invoiceData.transaction.payment_intent_id}`, 25, currentY);
    currentY += 6;
    doc.text(`Payment Status: ${this.capitalizeFirst(invoiceData.transaction.payment_status)}`, 25, currentY);

    // Footer
    const footerY = pageHeight - 30;
    doc.setFontSize(8);
    doc.setTextColor(secondaryColor);
    doc.setFont('helvetica', 'normal');
    doc.text('Thank you for choosing Way.com Car Wash!', pageWidth / 2, footerY, { align: 'center' });
    doc.text('For support, contact us at support@way.com', pageWidth / 2, footerY + 6, { align: 'center' });

    // Generate filename and download
    const filename = `invoice-${invoiceData.order.orderId}-${invoiceData.transaction.payment_intent_id.slice(-6)}.pdf`;
    doc.save(filename);
  }

  private formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  private formatAmountCents(amountInCents: string | number): string {
    const amount = typeof amountInCents === 'string' ? parseFloat(amountInCents) : amountInCents;
    const dollars = amount / 100;
    return `$${dollars.toFixed(2)}`;
  }

  private capitalizeFirst(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }
}
