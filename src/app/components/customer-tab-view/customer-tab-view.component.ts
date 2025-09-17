import { Component, OnInit, Input, Output, EventEmitter, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Customer } from '../customer-table/customer-table.component';
import { CustomerInfoTabComponent } from '../customer-info-tab/customer-info-tab.component';
import { VehiclesListComponent } from '../vehicles-list/vehicles-list.component';
import { ServiceHistoryComponent } from '../service-history/service-history.component';
import { AppointmentsComponent } from '../appointments/appointments.component';
import { ReviewsComponent } from '../reviews/reviews.component';

export interface TabItem {
  id: string;
  label: string;
  icon: string;
  active: boolean;
}

@Component({
  selector: 'app-customer-tab-view',
  standalone: true,
  imports: [CommonModule, CustomerInfoTabComponent, VehiclesListComponent, ServiceHistoryComponent, AppointmentsComponent, ReviewsComponent],
  templateUrl: './customer-tab-view.component.html',
  styleUrls: ['./customer-tab-view.component.scss']
})
export class CustomerTabViewComponent implements OnInit, AfterViewInit {
  @Input() customer: Customer | null = null;
  @Output() customerUpdated = new EventEmitter<void>();
  @ViewChild('tabListContainer', { static: false }) tabListContainer!: ElementRef;
  @ViewChild('tabList', { static: false }) tabList!: ElementRef;

  tabs: TabItem[] = [
    { id: 'customer-info', label: 'Customer Info', icon: 'assets/images/customer/user.svg', active: true },
    { id: 'vehicles', label: 'Vehicles', icon: 'assets/images/customer/car.svg', active: false },
    { id: 'service-history', label: 'Service History', icon: 'assets/images/customer/history.svg', active: false },
    { id: 'appointments', label: 'Appointments', icon: 'assets/images/customer/calendar-time.svg', active: false },
    { id: 'reviews', label: 'Reviews', icon: 'assets/images/customer/stars.svg', active: false }
  ];

  activeTabId: string = 'customer-info';
  canScrollLeft: boolean = false;
  canScrollRight: boolean = false;

  constructor() { }

  ngOnInit(): void {
  }

  ngAfterViewInit(): void {
    // Check scroll state after view init
    setTimeout(() => {
      this.updateScrollButtons();
    }, 100);

    // Add scroll event listener to update buttons when user scrolls manually
    if (this.tabListContainer) {
      this.tabListContainer.nativeElement.addEventListener('scroll', () => {
        this.updateScrollButtons();
      });
    }
  }

  onTabClick(tabId: string) {
    this.activeTabId = tabId;
    this.tabs.forEach(tab => {
      tab.active = tab.id === tabId;
    });
  }

  scrollTabs(direction: 'left' | 'right'): void {
    if (!this.tabListContainer) {
      return;
    }

    const container = this.tabListContainer.nativeElement;
    const scrollAmount = 200; // Adjust scroll amount as needed

    if (direction === 'left') {
      container.scrollBy({
        left: -scrollAmount,
        behavior: 'smooth'
      });
    } else {
      container.scrollBy({
        left: scrollAmount,
        behavior: 'smooth'
      });
    }

    // Update scroll buttons after scrolling
    setTimeout(() => {
      this.updateScrollButtons();
    }, 300);
  }

  private updateScrollButtons(): void {
    if (!this.tabListContainer || !this.tabList) {
      return;
    }

    const container = this.tabListContainer.nativeElement;
    const list = this.tabList.nativeElement;

    // Check if we can scroll left (content overflows on the left)
    this.canScrollLeft = container.scrollLeft > 0;

    // Check if we can scroll right (content overflows on the right)
    const maxScrollLeft = list.scrollWidth - container.clientWidth;
    this.canScrollRight = container.scrollLeft < maxScrollLeft - 1; // Small tolerance for floating point
  }

  getActiveTab(): TabItem | undefined {
    return this.tabs.find(tab => tab.active);
  }

  onCustomerUpdated(): void {
    // Pass the customer updated event up to the parent component
    this.customerUpdated.emit();
  }
} 