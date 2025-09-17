import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { ServiceHistoryRecord } from '../../shared/types';

export interface ServiceRecord {
  id: string;
  packageName: string;
  price: string;
  date: string;
  vehicle: string;
  location: string;
  wash_type: string;
}

@Component({
  selector: 'app-service-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './service-history.component.html',
  styleUrls: ['./service-history.component.scss']
})
/**
 * Service History Component
 * 
 * Displays a customer's service history with search functionality.
 * 
 * @example
 * <app-service-history [customerId]="selectedCustomerId"></app-service-history>
 */
export class ServiceHistoryComponent implements OnInit {
  @Input() customerId: string = '';
  
  searchQuery: string = '';
  serviceRecords: ServiceRecord[] = [];
  filteredRecords: ServiceRecord[] = [];
  loading: boolean = false;
  error: string = '';

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    if (this.customerId) {
      this.loadServiceHistory();
    }
  }

  loadServiceHistory(): void {
    this.loading = true;
    this.error = '';
    
    this.apiService.getServiceHistory(this.customerId).subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.serviceRecords = this.mapApiDataToServiceRecords(response.data);
          this.filteredRecords = [...this.serviceRecords];
        } else {
          this.error = response.message || 'Failed to load service history';
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading service history:', error);
        this.error = 'Failed to load service history. Please try again.';
        this.loading = false;
      }
    });
  }

  private mapApiDataToServiceRecords(apiData: ServiceHistoryRecord[]): ServiceRecord[] {
    return apiData.map(record => ({
      id: record.id,
      packageName: record.package_name,
      price: `$${record.final_price}`,
      date: this.formatDate(record.appointment_time),
      vehicle: `${record.year} ${record.make} ${record.model}`,
      location: record.branch,
      wash_type: record.wash_type
    }));
  }

  private formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  onSearchChange(): void {
    if (!this.searchQuery.trim()) {
      this.filteredRecords = [...this.serviceRecords];
      return;
    }

    const query = this.searchQuery.toLowerCase();
    this.filteredRecords = this.serviceRecords.filter(record =>
      record.packageName.toLowerCase().includes(query) ||
      record.vehicle.toLowerCase().includes(query) ||
      record.location.toLowerCase().includes(query) ||
      record.date.toLowerCase().includes(query)
    );
  }

  onDownloadInvoice(recordId: string): void {
    console.log('Downloading invoice for record:', recordId);
    // Implement download logic here
  }
} 