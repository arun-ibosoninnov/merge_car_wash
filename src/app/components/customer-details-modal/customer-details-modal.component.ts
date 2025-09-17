import { Component, OnInit, OnChanges, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { Customer } from '../customer-table/customer-table.component';
import { CustomerTabViewComponent } from '../customer-tab-view/customer-tab-view.component';
import { CustomerStatusActiveModalComponent } from '../customer-status-active-modal/customer-status-active-modal.component';
import { CustomerStatusInactiveModalComponent } from '../customer-status-inactive-modal/customer-status-inactive-modal.component';
import { CustomerService } from '../../services/customer.service';

@Component({
  selector: 'app-customer-details-modal',
  standalone: true,
  imports: [
    CommonModule, 
    CustomerTabViewComponent,
    CustomerStatusActiveModalComponent,
    CustomerStatusInactiveModalComponent
  ],
  templateUrl: './customer-details-modal.component.html',
  styleUrls: ['./customer-details-modal.component.scss']
})
export class CustomerDetailsModalComponent implements OnInit, OnChanges {
  @Input() customer: Customer | null = null;
  @Input() isVisible: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() statusUpdated = new EventEmitter<void>();
  @Output() customerUpdated = new EventEmitter<void>();

  isCustomerActive: boolean = false;
  isUpdatingStatus: boolean = false;
  showActiveModal: boolean = false;
  showInactiveModal: boolean = false;
  pendingStatus: string = '';

  constructor(
    private customerService: CustomerService,
    private messageService: MessageService
  ) { }

  ngOnInit(): void {
    this.updateToggleState();
  }

  ngOnChanges(): void {
    this.updateToggleState();
  }

  private updateToggleState(): void {
    if (this.customer) {
      this.isCustomerActive = this.customer.customer_status === 'active';
    }
  }

  onToggleChange(event: any): void {
    // Prevent the checkbox change since we need confirmation
    event.target.checked = this.isCustomerActive;
    
    // Determine what action user wants to take
    const targetStatus = this.isCustomerActive ? 'inactive' : 'active';
    this.pendingStatus = targetStatus;
    
    // Show appropriate modal
    if (targetStatus === 'active') {
      this.showActiveModal = true;
    } else {
      this.showInactiveModal = true;
    }
  }

  onActiveModalClose(): void {
    this.showActiveModal = false;
    this.pendingStatus = '';
  }

  onInactiveModalClose(): void {
    this.showInactiveModal = false;
    this.pendingStatus = '';
  }

  onActiveModalConfirm(): void {
    this.updateCustomerStatus('active');
  }

  onInactiveModalConfirm(): void {
    this.updateCustomerStatus('inactive');
  }

  private updateCustomerStatus(status: string): void {
    if (!this.customer) return;

    this.isUpdatingStatus = true;
    
    this.customerService.updateCustomerStatus(this.customer.id, status).subscribe({
      next: (response) => {
        if (response.status) {
          // Update local customer data
          this.customer!.customer_status = status;
          this.isCustomerActive = status === 'active';
          
          // Show success toast
          this.messageService.add({
            severity: 'success',
            summary: 'Customer records updated!',
            detail:  `${this.customer?.name} as been updated successfully`
          });
          
          // Emit status updated event
          this.statusUpdated.emit();
        } else {
          this.showErrorToast('Failed to update customer status.');
        }
        
        // Close modals and reset state
        this.showActiveModal = false;
        this.showInactiveModal = false;
        this.isUpdatingStatus = false;
        this.pendingStatus = '';
      },
      error: (error) => {
        console.error('Error updating customer status:', error);
        this.showErrorToast('An error occurred while updating customer status.');
        
        // Revert toggle state
        this.isCustomerActive = this.customer!.customer_status === 'active';
        
        // Close modals and reset state
        this.showActiveModal = false;
        this.showInactiveModal = false;
        this.isUpdatingStatus = false;
        this.pendingStatus = '';
      }
    });
  }

  private showErrorToast(message: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: message
    });
  }

  onClose() {
    this.close.emit();
  }

  onBackdropClick(event: Event) {
    // Close modal when clicking on backdrop
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  getInitials(name: string): string {
    if (!name) return '??';
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }

  onCustomerUpdated(): void {
    // Emit customer updated event to parent component (table)
    this.customerUpdated.emit();
  }
} 