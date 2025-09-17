import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerService } from '../../services/customer.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-customer-information',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './customer-information.component.html',
  styleUrls: ['./customer-information.component.scss']
})
export class CustomerInformationComponent implements OnChanges {
  @Input() appointment: any;
  customer$: Observable<any> | undefined;

  constructor(private customerService: CustomerService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['appointment'] && this.appointment && this.appointment.customer_id) {
      this.customer$ = this.customerService.getCustomerProfile(this.appointment.customer_id);
    }
  }

  getCustomerFullName(customerData: any): string {
    if (!customerData) return '';
    if (customerData.name) return customerData.name; // Fallback for backward compatibility
    if (!customerData.first_name) return '';
    if (!customerData.last_name) return customerData.first_name;
    return `${customerData.first_name} ${customerData.last_name}`;
  }
}
