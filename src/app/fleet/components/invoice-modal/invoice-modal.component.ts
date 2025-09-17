import { Component, Input, Output, EventEmitter, signal, computed, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarModule } from 'primeng/calendar';

export interface InvoiceModalData {
  fleetName: string;
  totalVehicles: number;
  pricePerVehicle: number;
  subtotal: number;
  tax: number;
  grandTotal: number;
}

@Component({
  selector: 'app-invoice-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, CalendarModule],
  templateUrl: './invoice-modal.component.html',
  styleUrls: ['./invoice-modal.component.scss']
})
export class InvoiceModalComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Input() data: InvoiceModalData | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() generate = new EventEmitter<void>();

  // Form data
  readonly invoicePeriod = signal<string>('Current Month');
  readonly includeAllServices = signal<boolean>(false);
  readonly includeTax = signal<boolean>(false);
  readonly showRadioGroup = signal<boolean>(false);
  readonly startDate = signal<Date | null>(null);
  readonly endDate = signal<Date | null>(null);
  readonly activeCalendar = signal<'start' | 'end' | null>(null);

  // Computed values
  readonly subtotal = computed(() => {
    if (!this.data) return 0;
    return this.data.totalVehicles * this.data.pricePerVehicle;
  });

  readonly taxAmount = computed(() => {
    if (!this.includeTax()) return 0;
    return this.subtotal() * 0.08;
  });

  readonly grandTotal = computed(() => {
    return this.subtotal() + this.taxAmount();
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && this.data) {
      // Reset form when new data is provided
      this.invoicePeriod.set('Current Month');
      this.includeAllServices.set(false);
      this.includeTax.set(false);
    }
  }

  onClose(): void {
    this.close.emit();
  }

  onGenerate(): void {
    this.generate.emit();
  }

  onInvoicePeriodChange(value: string): void {
    this.invoicePeriod.set(value);
  }

  onAllServicesChange(checked: boolean): void {
    this.includeAllServices.set(checked);
  }

  onIncludeTaxChange(checked: boolean): void {
    this.includeTax.set(checked);
  }

  toggleRadioGroup(): void {
    this.showRadioGroup.update(show => !show);
  }

  toggleCalendar(): void {
    // TODO: Implement calendar functionality
    console.log('Calendar toggled');
  }

  onStartDateChange(date: Date): void {
    this.startDate.set(date);
  }

  onEndDateChange(date: Date): void {
    this.endDate.set(date);
  }

}
