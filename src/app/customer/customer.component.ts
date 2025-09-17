import { Component, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { CustomerStatsCardComponent } from '../components/customer-stats-card/customer-stats-card.component';
import { CustomerStatData, CustomerStatisticsApiResponse } from '../shared/types';
import { AddCustomerModalComponent } from '../components/add-customer-modal/add-customer-modal.component';
import { CustomerTableComponent } from '../components/customer-table/customer-table.component';
import { CustomerService, CustomerData } from '../services/customer.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [CommonModule, SideNavComponent, HeaderComponent, CustomerStatsCardComponent, AddCustomerModalComponent, CustomerTableComponent],
  templateUrl: './customer.component.html',
  styleUrl: './customer.component.scss'
})
export class CustomerComponent implements OnInit {
  @ViewChild(AddCustomerModalComponent) addCustomerModal!: AddCustomerModalComponent;
  @ViewChild(CustomerTableComponent) customerTable!: CustomerTableComponent;
  
  isModalOpen = false;
  pendingCustomerData: CustomerData | null = null;

  customerStats: CustomerStatData[] = [];

  constructor(
    private customerService: CustomerService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    this.loadCustomerStatistics();
  }

  private loadCustomerStatistics() {
    this.customerService.getCustomerStatistics().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.customerStats = this.transformApiDataToStats(response.data);
        }
      },
      error: (error) => {
        console.error('Error loading customer statistics:', error);
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: 'Failed to load customer statistics. Please try again.',
          life: 3000 
        });
        // Fallback to default stats if API fails
        this.setDefaultStats();
      }
    });
  }

  private transformApiDataToStats(data: CustomerStatisticsApiResponse): CustomerStatData[] {
    const formatValue = (value: string | null): string => {
      return value || '0';
    };

    const formatPercentage = (value: string | null): string => {
      if (!value) return '0%';
      const numValue = parseFloat(value);
      return numValue >= 0 ? `+${value}%` : `${value}%`;
    };

    return [
      {
        title: 'Total Revenue',
        value: `$${formatValue(data.revenue_this_month)}`,
        percentage: formatPercentage(data.revenue_growth_percentage),
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #A9DF85 0%, #6DA548 100%)',
        icon: 'assets/images/analytics-icon'
      },
      {
        title: 'Average Visits',
        value: formatValue(data.visits_this_month),
        percentage: formatPercentage(data.visit_growth_percentage),
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
        icon: 'assets/images/customers-icon'
      },
      {
        title: 'Total Customers',
        value: formatValue(data.total_customers_this_month),
        percentage: formatPercentage(data.customer_growth_percentage),
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
        icon: 'assets/images/customers-icon'
      },
      {
        title: 'New Customers',
        value: formatValue(data.new_customers_this_month),
        percentage: formatPercentage(data.new_customers_growth_percentage),
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #77D7EA 0%, #42ADC0 100%)',
        icon: 'assets/images/customers-icon'
      }
    ];
  }

  private setDefaultStats() {
    this.customerStats = [
      {
        title: 'Total Revenue',
        value: '$0',
        percentage: '0%',
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #A9DF85 0%, #6DA548 100%)',
        icon: 'assets/images/analytics-icon'
      },
      {
        title: 'Average Visits',
        value: '0',
        percentage: '0%',
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
        icon: 'assets/images/customers-icon'
      },
      {
        title: 'Total Customers',
        value: '0',
        percentage: '0%',
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
        icon: 'assets/images/customers-icon'
      },
      {
        title: 'New Customers',
        value: '0',
        percentage: '0%',
        periodText: 'this month',
        gradient: 'linear-gradient(180deg, #77D7EA 0%, #42ADC0 100%)',
        icon: 'assets/images/customers-icon'
      }
    ];
  }

  openModal() {
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    // Reset modal form state when closing
    if (this.addCustomerModal) {
      this.addCustomerModal.resetSubmittingState();
      this.addCustomerModal.clearDuplicateCustomerError();
    }
  }

  onCustomerCreated(customerData: CustomerData) {
    console.log('Creating customer:', customerData);
    this.pendingCustomerData = customerData;
    
    // First attempt without force_create
    this.customerService.createCustomer(customerData, false).subscribe({
      next: (response) => {
        console.log('Customer created successfully:', response);
        this.handleSuccessfulCreation(customerData);
      },
      error: (error) => {
        console.error('Error creating customer:', error);
        
        // Check if it's a duplicate customer error
        if (this.isDuplicateCustomerError(error)) {
          this.handleDuplicateCustomer(error, customerData);
        } else {
          this.handleCreationError(error);
        }
      }
    });
  }

  private isDuplicateCustomerError(error: any): boolean {
    // Check if the error indicates a duplicate customer
    // This will depend on your API's error response format
    return error.status === 409 || 
           (error.error && error.error.message && error.error.message.toLowerCase().includes('duplicate')) ||
           (error.error && error.error.message && error.error.message.toLowerCase().includes('already exists'));
  }

  private handleDuplicateCustomer(error: any, customerData: CustomerData) {
    // Extract existing customer data from error response
    let errorMessage = 'A customer with this information already exists.';
    
    if (error.error && error.error.existing_customer) {
      const existing = error.error.existing_customer;
      const existingName = this.getFullName(existing.first_name || existing.name, existing.last_name) || `${customerData.firstName} ${customerData.lastName}`;
      errorMessage = `A customer named "${existingName}" with email "${existing.email || customerData.email}" already exists.`;
    } else if (error.error && error.error.message) {
      errorMessage = error.error.message;
    }
    
    // Show error in the add customer modal instead of separate modal
    if (this.addCustomerModal) {
      this.addCustomerModal.setDuplicateCustomerError(errorMessage);
    }
  }

  private handleCreationError(error: any) {
    this.messageService.add({ 
      severity: 'error', 
      summary: 'Error', 
      detail: error.error?.message || 'Failed to create customer. Please try again.',
      life: 3000 
    });
    
    // Reset the modal's submitting state so user can try again
    if (this.addCustomerModal) {
      this.addCustomerModal.resetSubmittingState();
    }
  }

  private handleSuccessfulCreation(customerData: CustomerData) {
    this.messageService.add({ 
      severity: 'success', 
      summary: 'Success', 
      detail: customerData.firstName + ' ' + customerData.lastName + ' is now in your customer list.',
      life: 3000 
    });
    
    // Refresh the customer table and statistics
    if (this.customerTable) {
      this.customerTable.refreshTable();
    }
    this.loadCustomerStatistics();
    
    this.closeModal();
    this.pendingCustomerData = null;
  }




  private getFullName(firstName: string, lastName: string | null): string {
    if (!firstName) return '';
    if (!lastName) return firstName;
    return `${firstName} ${lastName}`;
  }

  private getInitials(firstName: string, lastName?: string | null): string {
    let initials = '';
    
    if (firstName) {
      initials += firstName.charAt(0).toUpperCase();
    }
    
    if (lastName) {
      initials += lastName.charAt(0).toUpperCase();
    }
    
    // If we only have firstName and no lastName, take first two characters of firstName
    if (!lastName && firstName.length > 1) {
      initials = firstName.substring(0, 2).toUpperCase();
    }
    
    return initials || '??';
  }
}
