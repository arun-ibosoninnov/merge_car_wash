import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { TooltipModule } from 'primeng/tooltip';
import { CustomerStatsCardComponent } from '../../../components/customer-stats-card/customer-stats-card.component';
import { DashboardStatData } from '../../../shared/types';

@Component({
  selector: 'app-car-wash-tab',
  standalone: true,
  imports: [CommonModule, ChartModule, CustomerStatsCardComponent, TooltipModule],
  templateUrl: './car-wash-tab.component.html',
  styleUrl: '../../dashboard.component.scss'
})
export class CarWashTabComponent {
  @Input() selectedCarWashPeriod!: string;
  @Input() isCarWashDropdownOpen = false;
  @Input() periodOptions: Array<{ value: string; label: string }> = [];
  @Input() carWashDashboardStats: DashboardStatData[] = [];

  @Input() washesByHourData: any;
  @Input() washesByHourOptions: any;
  @Input() washesByServiceTypeData: any;
  @Input() washesByServiceTypeOptions: any;
  @Input() carWashStatsData: any;

  // Location dropdown (shared pattern with other tabs)
  @Input() selectedLocation: string = '';
  @Input() selectedLocationLabel: string = '';
  @Input() isLocationDropdownOpen = false;
  @Input() locationOptions: Array<{ value: string; label: string }> = [];
  @Input() isInitialLoad: boolean = true; // Track if this is initial page load
  @Input() hasAppliedFilters: boolean = false; // Track if filters have been applied

  @Output() toggleCarWashDropdown = new EventEmitter<void>();
  @Output() selectCarWashPeriod = new EventEmitter<string>();

  @Output() toggleLocationDropdown = new EventEmitter<void>();
  @Output() selectLocation = new EventEmitter<string>();

  // More reliable mobile/tablet detection
  get isMobileOrTablet(): boolean {
    // Check for user agent patterns
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    
    // Check screen size (common mobile/tablet breakpoints)
    const isSmallScreen = window.matchMedia('(max-width: 1024px)').matches;
    
    // Check for touch with screen size consideration
    const isTouchWithSmallScreen = (
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) && 
      isSmallScreen
    );
    
    // Check for specific mobile/tablet indicators
    const hasMobileUA = mobileRegex.test(userAgent);
    
    // Combine checks for better accuracy
    return hasMobileUA || isTouchWithSmallScreen;
  }

  // For backward compatibility, keeping the old property name
  get isTouch(): boolean {
    return this.isMobileOrTablet;
  }

  // Helper methods for Washes by Hour chart
  hasWashesByHourData(): boolean {
    const data = this.washesByHourData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  isWashesByHourDataEmpty(): boolean {
    const data = this.washesByHourData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Helper methods for Washes by Service Type chart
  hasWashesByServiceTypeData(): boolean {
    const data = this.washesByServiceTypeData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  isWashesByServiceTypeDataEmpty(): boolean {
    const data = this.washesByServiceTypeData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Dynamically derive legend items from the provided chart data
  get washesByServiceTypeLegendItems(): Array<{ label: string; color: string; value?: number }> {
    const labels: string[] = this.washesByServiceTypeData?.labels ?? [];
    const dataset = this.washesByServiceTypeData?.datasets?.[0] ?? {};
    const colors: string[] = dataset?.backgroundColor ?? [];
    const values: number[] = dataset?.data ?? [];

    return labels.map((label: string, index: number) => ({
      label,
      color: colors.length ? colors[index % colors.length] : '#cccccc',
      value: values[index]
    }));
  }

  // Calculate total washes from API data
  get totalWashes(): number {
    const data = this.washesByServiceTypeData?.datasets?.[0]?.data ?? [];
    return data.reduce((sum: number, value: number) => sum + value, 0);
  }

  // Check if stats data is empty
  isCarWashStatsDataEmpty(): boolean {
    return !this.carWashDashboardStats || this.carWashDashboardStats.length === 0 || 
           this.carWashDashboardStats.every(stat => stat.value === '0' || parseInt(stat.value) === 0);
  }

  // Check if all data sources are empty
  isAllDataEmpty(): boolean {
    return this.isWashesByHourDataEmpty() && 
           this.isWashesByServiceTypeDataEmpty();
  }

  // Helper method to determine if we should show the Figma empty state
  shouldShowEmptyState(): boolean {
    return !this.isInitialLoad && !this.hasAppliedFilters && this.isAllDataEmpty();
  }

  // Helper method to determine if we should show individual chart empty states
  shouldShowIndividualEmptyStates(): boolean {
    return this.hasAppliedFilters || !this.isInitialLoad;
  }
}


