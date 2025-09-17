import { Component, HostListener, OnInit } from '@angular/core';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { CommonModule } from '@angular/common';
import { TabViewComponent, TabItem } from '../components/tab-view/tab-view.component';
import { ChartModule } from 'primeng/chart';

import { RevenueTabComponent } from './tabs/revenue-tab/revenue-tab.component';
import { CustomerTabComponent } from './tabs/customer-tab/customer-tab.component';
import { CarWashTabComponent } from './tabs/car-wash-tab/car-wash-tab.component';
import { CampaignTabComponent } from './tabs/campaign-tab/campaign-tab.component';
import { DashboardStatData, ServiceOptinStatData, NewVsReturningData, RevenueStatisticsApiResponse, TopSellingServiceResponse, RevenueTrendResponse, DashboardCustomerStatisticsApiResponse } from '../shared/types';
import { ProfileService } from '../services/profile.service';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    SideNavComponent,
    HeaderComponent,
    TabViewComponent,
    CommonModule,
    ChartModule,
    // tab components
    RevenueTabComponent,
    CustomerTabComponent,
    CarWashTabComponent,
    CampaignTabComponent
  ],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  activeTab = 'Revenue';
  isDropdownOpen = false;
  selectedPeriod = 'today';
  // Revenue tab - Location dropdown
  isLocationDropdownOpen = false;
  selectedLocation: string = ''; // id
  selectedLocationLabel: string = '';
  locationOptions: Array<{ value: string; label: string }> = [];
  
  // Track initial load state and filter application for revenue tab
  isInitialLoad = true;
  hasAppliedFilters = false;
  
  // Car Wash Dashboard specific properties
  isCarWashDropdownOpen = false;
  selectedCarWashPeriod = 'Today';
  
  // Campaign Management Dashboard specific properties
  isCampaignDropdownOpen = false;
  selectedCampaignPeriod = 'Today';
  isCampaignTypeDropdownOpen = false;
  selectedCampaignType = 'Email Campaign';
  isCampaignNameDropdownOpen = false;
  selectedCampaignName = 'Summer Promo 2024';

  // Dashboard Statistics Data
  dashboardStats: DashboardStatData[] = [
    {
      title: 'Total Revenue',
      value: '0',
      percentage: '0',
      periodText: '',
      gradient: 'linear-gradient(180deg, #A9DF85 0%, #6DA548 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total revenue generated from all car wash locations in the selected period.'
    },
    {
      title: 'Active Members',
      value: '0',
      percentage: '0',
      periodText: '',
      gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
      icon: 'assets/images/customers-icon',
      tooltip: 'Number of active memberships during the selected period.'
    },
    {
      title: 'Avg. Revenue/Wash',
      value: '0',
      percentage: '0',
      periodText: '',
      gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Average revenue earned per car wash in the selected period.'
    },
    {
      title: 'Upsell Conversion',
      value: '0',
      percentage: '0',
      periodText: '',
      gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Percentage of car washes that resulted in an upsell during the selected period.'
    }
  ];

  // Customer Dashboard Statistics Data
  customerDashboardStats: DashboardStatData[] = [
    {
      title: 'Total Active Members',
      value: '0',
      percentage: '0',
      periodText: '',
      gradient: 'linear-gradient(180deg, #85DF9C 0%, #48A55F 100%)',
      icon: 'assets/images/customers-icon',
      tooltip: 'Number of customers with an active membership.'
    },
    {
      title: 'Customer Satisfaction',
      value: '0',
      percentage: '',
      periodText: '',
      gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
      icon: 'assets/images/customers-icon',
      tooltip: 'Average customer rating based on the latest available feedback.'
    },
    {
      title: 'Membership Renewal',
      value: '0',
      percentage: '',
      periodText: '',
      gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
      icon: 'assets/images/customers-icon',
      tooltip: 'Percentage of customers who have renewed their membership to date.'
    }
  ];

  // New vs Returning Customer Data
  newVsReturningData: NewVsReturningData = {
    title: 'New vs Returning',
    newCustomers: {
      count: '356',
      percentage: '24%'
    },
    returningCustomers: {
      count: '1478',
      percentage: '76%'
    },
    gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
    tooltip: 'Number of new vs returning customers each month.'
  };

  // Service Opt-in Statistics (White background cards)
  serviceOptinStats: ServiceOptinStatData[] = [
    {
      title: 'Oil Change Opt-in',
      value: '1,800',
      subText: 'customers enrolled',
      backgroundColor: '#FFFFFF',
      textColor: '#15172E',
      valueColor: '#73A0E9',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total number of customers enrolled for oil change services.'
    },
    {
      title: 'Insurance Coverage',
      value: '$33,87,930',
      subText: '$10k AD&D coverage',
      backgroundColor: '#FFFFFF',
      textColor: '#15172E',
      valueColor: '#B473E9',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total number of customers with $10K AD&D insurance coverage.'
    },
    {
      title: 'Gas Opt-in',
      value: '$10,39,155',
      subText: 'gas savings',
      backgroundColor: '#FFFFFF',
      textColor: '#15172E',
      valueColor: '#E973C6',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total gas savings received by customers.'
    },
    {
      title: 'Roadside Opt-in',
      value: '1,586 mi',
      subText: 'free miles received',
      backgroundColor: '#FFFFFF',
      textColor: '#15172E',
      valueColor: '#0D9A93',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total miles received by customers enrolled for roadside assistance.'
    }
  ];

  // Car Wash Dashboard Statistics Data (Based on Figma Design)
  carWashDashboardStats: DashboardStatData[] = [
    {
      title: 'Total Washes',
      value: '0',
      percentage: '',
      periodText: 'Today',
      gradient: 'linear-gradient(180deg, #85DF9C 0%, #48A55F 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total number of car washes completed in the selected time period.'
    },
    {
      title: 'Avg. Washes/Hr',
      value: '0',
      percentage: '',
      periodText: 'Based on operating hours',
      gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Average number of car washes completed every hour.'
    },
    {
      title: 'Bay Utilization',
      value: '0%',
      percentage: '',
      periodText: '0 mins',
      gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
      icon: 'assets/images/analytics-icon',
      showProgressBar: true,
      progressPercentage: 0,
      tooltip: 'Percentage of total washing capacity used across available bays.'
    },
    {
      title: 'Popular Service',
      value: '',
      percentage: '',
      periodText: '',
      gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'The most frequently purchased wash service by customers.'
    }
  ];

  // Car Wash Charts Data
  washesByHourData: any;
  washesByHourOptions: any;
  washesByServiceTypeData: any;
  washesByServiceTypeOptions: any;

  // Campaign Management Dashboard Statistics Data (Based on Figma Design)
  campaignDashboardStats: DashboardStatData[] = [
    {
      title: 'Emails',
      value: '1,250/2000',
      percentage: '',
      periodText: 'Sent/Total',
      gradient: 'linear-gradient(180deg, #85DF9C 0%, #48A55F 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total number of marketing emails sent vs planned.',
      showProgressBar: true,
      progressPercentage: 62.5
    },
    {
      title: 'Text Messages',
      value: '450/750',
      percentage: '',
      periodText: 'Sent/Total',
      gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total number of Text Messages sent vs planned.',
      showProgressBar: true,
      progressPercentage: 60
    },
    {
      title: 'Marketing Spend',
      value: '$850',
      percentage: '',
      periodText: 'Today',
      gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total amount spent for marketing campaigns in the selected period.'
    },
    {
      title: 'Avg. Conversion',
      value: '7.6%',
      percentage: '',
      periodText: 'Campaign performance',
      gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Percentage of users who purchased a wash after engaging with the campaign.'
    }
  ];

  // Campaign Bottom Statistics Cards
  campaignBottomStats: DashboardStatData[] = [
    {
      title: 'Returning Customers',
      value: '95',
      percentage: '',
      periodText: '',
      gradient: 'linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Number of customers who returned for another wash during the selected period.',
      textColor: '#73A0E9'
    },
    {
      title: 'Revenue Generated',
      value: '$12,500',
      percentage: '',
      periodText: '',
      gradient: 'linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 100%)',
      icon: 'assets/images/analytics-icon',
      tooltip: 'Total revenue from completed car washes in the selected period.',
      textColor: '#079271'
    }
  ];

  // Campaign Charts Data
  campaignPerformanceTrendData: any;
  campaignPerformanceTrendOptions: any;
  campaignFunnelData: any;
  campaignFunnelOptions: any;

  constructor(
    private profileService: ProfileService,
    private apiService: ApiService
  ) {
    this.initChartData();
  }

  ngOnInit(): void {
    // Load locations for location dropdown
    this.profileService.locations$.subscribe(locations => {
      this.locationOptions = (locations || []).map((loc: any) => ({ label: loc.branch, value: loc.id }));
      if (!this.selectedLocation) {
        if (this.locationOptions.length > 0) {
          this.selectedLocation = this.locationOptions[0].value;
          this.selectedLocationLabel = this.locationOptions[0].label;
        } else {
          this.selectedLocation = '';
          this.selectedLocationLabel = 'No Location';
        }
      }
      // Load revenue statistics after location is set
      this.loadRevenueStatistics();
      this.loadTopSellingServices();
      this.loadRevenueByServiceType();
      this.loadRevenueTrend();
      this.loadAverageRevenueTrend();
     
      // Load customer statistics (temporarily loading always for testing)
      console.log('Initialization complete - activeTab:', this.activeTab, 'selectedLocation:', this.selectedLocation);
      console.log('Loading customer statistics for testing...');
      this.loadCustomerStatistics();
      
      // Load car wash statistics
      this.loadCarWashStatistics();
      
      // Mark initial load as complete after first data load
      this.isInitialLoad = false;
    });
    this.profileService.loadLocations();
  }
  
  dashboardTabs: TabItem[] = [
    {
      name: 'Revenue',
      // icon: 'assets/images/sidebar/analytics-icon.svg'
    },
    {
      name: 'Customer', 
      // icon: 'assets/images/customer/user.svg'
    },
    {
      name: 'Car Wash',
      // icon: 'assets/images/customer/car.svg'
    },
    {
      name: 'Campaign Management',
      // icon: 'assets/images/settings-icons/headset.svg'
    }
  ];

  periodOptions = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'By Week' },
    { value: 'month', label: 'By Month' },
    { value: 'year', label: 'By Year' }
  ];

  // Campaign Management dropdown options
  campaignTypeOptions = [
    { value: 'Email Campaign', label: 'Email Campaign' },
    { value: 'Text Messages', label: 'Text Messages' },
    { value: 'Google', label: 'Google' },
    { value: 'Facebook', label: 'Facebook' }
  ];

  campaignNameOptions = [
    { value: 'Summer Promo 2024', label: 'Summer Promo 2024' },
    { value: 'Winter Special', label: 'Winter Special' },
    { value: 'Loyalty Rewards', label: 'Loyalty Rewards' },
    { value: 'New Customer Welcome', label: 'New Customer Welcome' }
  ];

  // Top Selling Service Data
  topSellingService = {
    name: 'Premium Wash & Wax',
    unitsSold: 0,
    revenue: 0
  };

  // Donut Chart Data for Revenue by Service Type
  revenueByServiceData: any;
  revenueByServiceOptions: any;

  // Line Chart Data for Revenue Trend by Day
  revenueTrendData: any;
  revenueTrendOptions: any;
  
  // Full-width chart (Revenue tab)
  avgRevenuePerTeamData: any;
  avgRevenuePerTeamOptions: any;
  revenueStatsData: any;
  customerStatsData: any;
  carWashStatsData: any;

  // Customer Dashboard Charts
  newVsReturningTrendData: any;
  newVsReturningTrendOptions: any;
  
  visitFrequencyData: any;
  visitFrequencyOptions: any;

  // Monthly Customer Acquisition Bar Chart
  monthlyAcquisitionData: any;
  monthlyAcquisitionOptions: any;

  onTabChange(tabName: string) {
    this.activeTab = tabName;
    console.log('Active tab changed to:', tabName, 'selectedLocation:', this.selectedLocation);
    
    // Load customer statistics when switching to Customer tab
    if (tabName === 'Customer') {
      console.log('Customer tab selected, attempting to load customer statistics...');
      if (this.selectedLocation) {
        this.loadCustomerStatistics();
      } else {
        console.log('No location selected yet, will load when location is available');
      }
    }
    
    // Load car wash statistics when switching to Car Wash tab
    if (tabName === 'Car Wash') {
      console.log('Car Wash tab selected, attempting to load car wash statistics...');
      if (this.selectedLocation) {
        this.loadCarWashStatistics();
        this.loadWashesByServiceType();
        this.loadWashCountTrend();
      } else {
        console.log('No location selected yet, will load when location is available');
      }
    }
  }

  toggleDropdown() {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  selectPeriod(period: string) {
    this.selectedPeriod = period;
    this.isDropdownOpen = false;
    // Mark that filters have been applied
    this.hasAppliedFilters = true;
    console.log('Selected period:', period);
    // Reload revenue statistics when period changes
    this.loadRevenueStatistics();
    this.loadTopSellingServices();
    this.loadRevenueByServiceType();
    this.loadRevenueTrend();
    this.loadAverageRevenueTrend();
    
    // Load customer statistics (temporarily loading always for testing)
    console.log('Loading customer statistics...');
    this.loadCustomerStatistics();
  }

  closeDropdown() {
    this.isDropdownOpen = false;
  }

  onDropdownClick(event: Event) {
    event.stopPropagation();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    // Close dropdown when clicking outside
    this.isDropdownOpen = false;
    this.isLocationDropdownOpen = false;
    this.isCarWashDropdownOpen = false;
    this.isCampaignDropdownOpen = false;
    this.isCampaignTypeDropdownOpen = false;
    this.isCampaignNameDropdownOpen = false;
  }

  // Revenue tab - Location dropdown handlers
  toggleLocationDropdown() {
    this.isLocationDropdownOpen = !this.isLocationDropdownOpen;
  }

  selectLocation(locationId: string) {
    this.selectedLocation = locationId || '';
    if (!locationId) {
      this.selectedLocationLabel = this.locationOptions.length > 0 ? '' : 'No Location';
    } else {
      const match = this.locationOptions.find(opt => opt.value === locationId);
      this.selectedLocationLabel = match ? match.label : locationId;
    }
    this.isLocationDropdownOpen = false;
    // Mark that filters have been applied (only if not initial load)
    if (!this.isInitialLoad) {
      this.hasAppliedFilters = true;
    }
    console.log('Selected location:', this.selectedLocationLabel || 'All Locations');
    // Reload revenue statistics when location changes
    this.loadRevenueStatistics();
    this.loadTopSellingServices();
    this.loadRevenueByServiceType();
    this.loadRevenueTrend();
    this.loadAverageRevenueTrend();
    
    // Load customer statistics (temporarily loading always for testing)
    console.log('Loading customer statistics...');
    this.loadCustomerStatistics();
    
    // Load car wash data
    this.loadCarWashStatistics();
    this.loadWashesByServiceType();
    this.loadWashCountTrend();
  }

  // Car Wash Dashboard specific methods
  toggleCarWashDropdown() {
    this.isCarWashDropdownOpen = !this.isCarWashDropdownOpen;
  }

  selectCarWashPeriod(period: string) {
    this.selectedPeriod = period;
    this.isCarWashDropdownOpen = false;
    console.log('Selected car wash period:', period);
    
    // Reload car wash data when period changes
    if (this.selectedLocation) {
      this.loadCarWashStatistics();
      this.loadWashesByServiceType();
      this.loadWashCountTrend();
    }
  }

  // Campaign Management Dashboard specific methods
  toggleCampaignDropdown() {
    this.isCampaignDropdownOpen = !this.isCampaignDropdownOpen;
  }

  selectCampaignPeriod(period: string) {
    this.selectedPeriod = period;
    this.isCampaignDropdownOpen = false;
    console.log('Selected campaign period:', period);
  }

  toggleCampaignTypeDropdown() {
    this.isCampaignTypeDropdownOpen = !this.isCampaignTypeDropdownOpen;
  }

  selectCampaignType(type: string) {
    this.selectedCampaignType = type;
    this.isCampaignTypeDropdownOpen = false;
    console.log('Selected campaign type:', type);
  }

  toggleCampaignNameDropdown() {
    this.isCampaignNameDropdownOpen = !this.isCampaignNameDropdownOpen;
  }

  selectCampaignName(name: string) {
    this.selectedCampaignName = name;
    this.isCampaignNameDropdownOpen = false;
    console.log('Selected campaign name:', name);
  }

  loadRevenueStatistics() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getRevenueStatistics(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            this.dashboardStats = this.mapRevenueStatsToCards(response.data);
            this.revenueStatsData = response.data;
          }
        },
        error: (error) => {
          console.error('Error loading revenue statistics:', error);
          // Keep existing static data on error
        }
      });
  }

  loadTopSellingServices() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getTopSellingServices(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            this.topSellingService = {
              name: response.data.name,
              unitsSold: response.data.total_orders,
              revenue: response.data.total_revenue
            };
          }
        },
        error: (error) => {
          console.error('Error loading top selling services:', error);
          // Keep existing static data on error
        }
      });
  }

  loadRevenueByServiceType() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getRevenueByServiceType(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            // Update the chart data with the API response
            this.revenueByServiceData = {
              labels: response.data.labels,
              datasets: [
                {
                  data: response.data.data,
                  backgroundColor: [
                    '#76DB9B', // Basic Wash - Green
                    '#FF8780', // Premium Wash - Red/Pink
                    '#8183F4', // Detail Service - Blue
                    '#C996FA', // Membership - Purple
                    '#F38EC0'  // Add-ons - Pink
                  ],
                  borderWidth: 0,
                  cutout: '60%'
                }
              ]
            };
          }
        },
        error: (error) => {
          console.error('Error loading revenue by service type:', error);
          // Keep existing static data on error
        }
      });
  }

  loadRevenueTrend() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getRevenueTrend(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            // Calculate dynamic max value from API data
            const dynamicMax = this.calculateDynamicMax(response.data.data);
            
            // Update the chart data with the API response
            this.revenueTrendData = {
              labels: response.data.labels,
              datasets: [
                {
                  label: 'Revenue',
                  data: response.data.data,
                  backgroundColor: 'rgba(116, 219, 155, 0.3)',
                  borderColor: '#74DB9B',
                  borderWidth: 2,
                  fill: true,
                  tension: 0.4,
                  pointBackgroundColor: '#74DB9B',
                  pointBorderColor: '#FFFFFF',
                  pointBorderWidth: 2,
                  pointRadius: 6,
                  pointHoverRadius: 8,
                  pointHoverBackgroundColor: '#74DB9B',
                  pointHoverBorderColor: '#FFFFFF',
                  pointHoverBorderWidth: 2
                }
              ]
            };
            
            // Update chart options with dynamic max value
            this.revenueTrendOptions = {
              ...this.revenueTrendOptions,
              scales: {
                ...this.revenueTrendOptions.scales,
                y: {
                  ...this.revenueTrendOptions.scales.y,
                  max: dynamicMax
                }
              }
            };
          }
        },
        error: (error) => {
          console.error('Error loading revenue trend:', error);
          // Keep existing static data on error
        }
      });
  }

  loadAverageRevenueTrend() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getAverageRevenueTrend(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            // Calculate dynamic max value from API data
            const dynamicMax = this.calculateDynamicMax(response.data.data);
            
            // Update the chart data with the API response
            this.avgRevenuePerTeamData = {
              labels: response.data.labels,
              datasets: [
                {
                  label: response.data.title,
                  data: response.data.data,
                  borderColor: '#FF8780',
                  backgroundColor: 'rgba(255, 135, 128, 0.15)',
                  borderWidth: 2,
                  fill: true,
                  tension: 0.4,
                  pointBackgroundColor: '#FF8780',
                  pointBorderColor: '#FF8780',
                  pointRadius: 0,
                  pointHoverRadius: 6,
                  pointHoverBackgroundColor: '#FF8780',
                  pointHoverBorderColor: '#ffffff',
                  pointHoverBorderWidth: 2
                }
              ]
            };
            
            // Update chart options with dynamic max value
            this.avgRevenuePerTeamOptions = {
              ...this.avgRevenuePerTeamOptions,
              scales: {
                ...this.avgRevenuePerTeamOptions.scales,
                y: {
                  ...this.avgRevenuePerTeamOptions.scales.y,
                  max: dynamicMax
                }
              }
            };
          }
        },
        error: (error) => {
          console.error('Error loading average revenue trend:', error);
          // Keep existing static data on error
        }
      });
  }

  loadCustomerStatistics() {
    console.log('loadCustomerStatistics called', { selectedLocation: this.selectedLocation, selectedPeriod: this.selectedPeriod });
    
    if (!this.selectedLocation) {
      console.log('loadCustomerStatistics: No location selected, returning');
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    console.log('loadCustomerStatistics: Making API call', { filterBy, selectedLocation: this.selectedLocation });
    
    this.apiService.getCustomerStatistics(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          console.log('Customer statistics API response:', response);
          if (response.status && response.data) {
            console.log('Mapping customer statistics data:', response.data);
            this.customerStatsData = response.data; 
            this.customerDashboardStats = this.mapCustomerStatsToCards(response.data);
            this.newVsReturningData = this.mapCustomerStatsToNewVsReturning(response.data);
            console.log('Updated customerDashboardStats:', this.customerDashboardStats);
            console.log('Updated newVsReturningData:', this.newVsReturningData);
          } else {
            console.warn('Customer statistics API returned invalid response:', response);
          }
        },
        error: (error) => {
          console.error('Error loading customer statistics:', error);
          // Keep existing static data on error
        }
      });

    // Load visit frequency data
    this.loadCustomerVisitFrequency();
    
    // Load customer trend data for charts
    this.loadCustomerTrend();
    this.loadWashesByServiceType();
    this.loadWashCountTrend();
  }

  loadCustomerTrend() {
    console.log('loadCustomerTrend called', { selectedLocation: this.selectedLocation, selectedPeriod: this.selectedPeriod });
    
    if (!this.selectedLocation) {
      console.log('loadCustomerTrend: No location selected, returning');
      return;
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    console.log('loadCustomerTrend: Making API call', { filterBy, selectedLocation: this.selectedLocation });
    
    this.apiService.getCustomerTrend(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          console.log('Customer trend API response:', response);
          if (response.status && response.data) {
            console.log('Mapping customer trend data:', response.data);
            this.updateCustomerTrendCharts(response.data);
          } else {
            console.warn('Customer trend API returned invalid response:', response);
          }
        },
        error: (error) => {
          console.error('Error loading customer trend:', error);
          // Keep existing static data on error
        }
      });
  }

  updateCustomerTrendCharts(data: any) {
    // Calculate dynamic max value from both datasets
    const dynamicMax = this.calculateDynamicMax([data.newCustomers, data.returningCustomers]);
    
    // Update New vs Returning Customers Trend Chart (Line Chart)
    this.newVsReturningTrendData = {
      labels: data.labels,
      datasets: [
        {
          label: 'New customers',
          data: data.newCustomers,
          borderColor: '#8183F4',
          backgroundColor: 'rgba(129, 131, 244, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#8183F4',
          pointBorderColor: '#8183F4',
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderWidth: 0,
          pointHoverBorderColor: '#8183F4',
          pointHoverBorderWidth: 2
        },
        {
          label: 'Returning customers',
          data: data.returningCustomers,
          borderColor: '#B5B6F2',
          backgroundColor: 'rgba(181, 182, 242, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#B5B6F2',
          pointBorderColor: '#B5B6F2',
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderWidth: 0,
          pointHoverBorderColor: '#B5B6F2',
          pointHoverBorderWidth: 2
        }
      ]
    };

    // Update chart options with dynamic max value
    this.newVsReturningTrendOptions = {
      ...this.newVsReturningTrendOptions,
      scales: {
        ...this.newVsReturningTrendOptions.scales,
        y: {
          ...this.newVsReturningTrendOptions.scales.y,
          max: dynamicMax
        }
      }
    };

    // Update Monthly Customer Acquisition Chart (Bar Chart)
    this.monthlyAcquisitionData = {
      labels: data.labels,
      datasets: [
        {
          label: 'New customers',
          data: data.newCustomers,
          backgroundColor: '#8183F4',
          borderRadius: 2,
          borderSkipped: false,
          maxBarThickness: 34
        },
        {
          label: 'Returning customers',
          data: data.returningCustomers,
          backgroundColor: '#B5B6F2',
          borderRadius: 2,
          borderSkipped: false,
          maxBarThickness: 34
        }
      ]
    };

    // Update monthly acquisition chart options with dynamic max value
    this.monthlyAcquisitionOptions = {
      ...this.monthlyAcquisitionOptions,
      scales: {
        ...this.monthlyAcquisitionOptions.scales,
        y: {
          ...this.monthlyAcquisitionOptions.scales.y,
          max: dynamicMax
        }
      }
    };
  }

  loadCustomerVisitFrequency() {
    console.log('loadCustomerVisitFrequency called', { selectedLocation: this.selectedLocation, selectedPeriod: this.selectedPeriod });
    
    if (!this.selectedLocation) {
      console.log('loadCustomerVisitFrequency: No location selected, returning');
      return;
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    console.log('loadCustomerVisitFrequency: Making API call', { filterBy, selectedLocation: this.selectedLocation });
    
    this.apiService.getCustomerVisitFrequency(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          console.log('Customer visit frequency API response:', response);
          if (response.status && response.data) {
            console.log('Updating visit frequency chart with API data:', response.data);
            this.updateVisitFrequencyChart(response.data);
          } else {
            console.warn('Customer visit frequency API returned invalid response:', response);
          }
        },
        error: (error) => {
          console.error('Error loading customer visit frequency:', error);
          // Keep existing static data on error
        }
      });
  }

  private updateVisitFrequencyChart(apiData: any) {
    console.log('Updating visit frequency chart with data:', apiData);
    
    // Map API data to chart format
    this.visitFrequencyData = {
      labels: apiData.labels || [],
      datasets: [
        {
          data: apiData.data || [],
          backgroundColor: this.getVisitFrequencyColors(apiData.labels || []),
          borderWidth: 0,
          cutout: '60%'
        }
      ]
    };

    console.log('Updated visitFrequencyData:', this.visitFrequencyData);
  }

  private getVisitFrequencyColors(labels: string[]): string[] {
    // Define color mapping for different visit frequencies
    const colorMap: { [key: string]: string } = {
      '7+ visits': '#8183F4', // Blue
      '4-6 visits': '#A855F7', // Red/Pink
      '4-5 visits': '#a9df85', // Blue - New specific color for 4-5 visits
      '2-3 visits': '#F2D066', // Yellow
      '1 visit': '#76DB9B', // Green
      // Fallback colors for other possible labels
      '5+ visits': '#a9df85',
      '3-4 visits': '#FF8780',
      '2 visits': '#F2D066',
      '1-2 visits': '#76DB9B'
    };

    // Default colors if specific labels don't match
    const defaultColors = ['#8183F4', '#FF8780', '#F2D066', '#76DB9B', '#A855F7', '#F59E0B', '#10B981', '#EF4444'];

    return labels.map((label, index) => {
      return colorMap[label] || defaultColors[index % defaultColors.length];
    });
  }

  private calculateDynamicMax(data: number[] | number[][]): number {
    let maxValue = 0;
    
    // Handle both single array and array of arrays (multiple datasets)
    if (Array.isArray(data[0])) {
      // Multiple datasets
      (data as number[][]).forEach(dataset => {
        const datasetMax = Math.max(...dataset);
        maxValue = Math.max(maxValue, datasetMax);
      });
    } else {
      // Single dataset
      maxValue = Math.max(...(data as number[]));
    }
    
    // Add 20% padding to the max value for better visualization
    const paddedMax = maxValue * 1.2;
    
    // Round up to nearest nice number for better axis labeling
    if (paddedMax <= 10) {
      return Math.ceil(paddedMax);
    } else if (paddedMax <= 100) {
      return Math.ceil(paddedMax / 10) * 10;
    } else if (paddedMax <= 1000) {
      return Math.ceil(paddedMax / 100) * 100;
    } else {
      return Math.ceil(paddedMax / 1000) * 1000;
    }
  }

  loadWashesByServiceType() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getWashesByServiceType(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            // Update the chart data with the API response
            this.washesByServiceTypeData = {
              labels: response.data.labels,
              datasets: [
                {
                  data: response.data.data,
                  backgroundColor: [
                    '#76DB9B', // Basic Wash - Green
                    '#FF8780', // Premium Wash - Red/Pink
                    '#8183F4', // Deluxe Wash - Blue
                    '#C996FA'  // Full Detail - Purple
                  ],
                  borderWidth: 0,
                  cutout: '60%'
                }
              ]
            };
          }
        },
        error: (error) => {
          console.error('Error loading washes by service type:', error);
          // Keep existing static data on error
        }
      });
  }

  loadWashCountTrend() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getWashCountTrend(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            const washesData = response.data.data;
            const dynamicMax = this.calculateDynamicMax(washesData);
            
            // Update the chart data with the API response
            this.washesByHourData = {
              labels: response.data.labels,
              datasets: [
                {
                  label: 'Washes',
                  data: washesData,
                  borderColor: '#0CF0BB',
                  backgroundColor: 'rgba(41, 245, 150, 0.2)',
                  borderWidth: 1,
                  fill: true,
                  tension: 0.4,
                  pointBackgroundColor: '#0CF0BB',
                  pointBorderColor: '#0CF0BB',
                  pointRadius: 0,
                  pointHoverRadius: 6,
                  pointHoverBackgroundColor: '#0CF0BB',
                  pointHoverBorderColor: '#ffffff',
                  pointHoverBorderWidth: 2
                }
              ]
            };

            // Update chart options with new dynamic max
            this.washesByHourOptions = {
              ...this.washesByHourOptions,
              scales: {
                ...this.washesByHourOptions.scales,
                y: {
                  ...this.washesByHourOptions.scales.y,
                  ticks: {
                    ...this.washesByHourOptions.scales.y.ticks,
                    stepSize: Math.ceil(dynamicMax / 5)
                  },
                  max: dynamicMax
                }
              }
            };
          }
        },
        error: (error) => {
          console.error('Error loading wash count trend:', error);
          // Keep existing static data on error
        }
      });
  }

  loadCarWashStatistics() {
    if (!this.selectedLocation) {
      return; // Don't load if no location is selected
    }

    const filterBy = this.mapPeriodToApiFormat(this.selectedPeriod);
    
    this.apiService.getWashCount(filterBy, this.selectedLocation)
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            this.carWashDashboardStats = this.mapWashCountToCards(response.data);
            this.carWashStatsData = response.data;
          }
        },
        error: (error) => {
          console.error('Error loading car wash statistics:', error);
          // Keep existing static data on error
        }
      });
  }

  private mapPeriodToApiFormat(period: string): string {
    switch (period) {
      case 'today': return 'today';
      case 'week': return 'week';
      case 'month': return 'month';
      case 'year': return 'year';
      default: return 'week';
    }
  }

  private getPeriodTextForComparison(): string {
    switch (this.selectedPeriod) {
      case 'today':
        return 'vs last day';
      case 'week':
        return 'vs last week';
      case 'month':
        return 'vs last month';
      case 'year':
        return 'vs last year';
      default:
        return 'vs last day';
    }
  }

  private getPeriodTextForDisplay(): string {
    switch (this.selectedPeriod) {
      case 'today':
        return 'Today';
      case 'week':
        return 'This week';
      case 'month':
        return 'This month';
      case 'year':
        return 'This year';
      default:
        return 'Today';
    }
  }

  private mapRevenueStatsToCards(data: RevenueStatisticsApiResponse): DashboardStatData[] {
    const periodText = this.getPeriodTextForComparison();
    return [
      {
        title: 'Total Revenue',
        value: data.revenue.value === 0 ? '-' : `$${data.revenue.value.toLocaleString()}`,
        percentage: data.revenue.growth > 0 ? `+${data.revenue.growth}%` : `${data.revenue.growth}%`,
        periodText,
        gradient: 'linear-gradient(180deg, #A9DF85 0%, #6DA548 100%)',
        icon: 'assets/images/analytics-icon',
        tooltip: 'Total revenue generated from all car wash locations in the selected period.'
      },
      {
        title: 'Active Members',
        value: data.active_members.value === 0 ? '-' : data.active_members.value.toLocaleString(),
        percentage: data.active_members.growth > 0 ? `+${data.active_members.growth}%` : `${data.active_members.growth}%`,
        periodText,
        gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
        icon: 'assets/images/customers-icon',
        tooltip: 'Number of active memberships during the selected period.'
      },
      {
        title: 'Avg. Revenue/Wash',
        value: data.avg_revenue_per_wash.value === 0 ? '-' : `$${data.avg_revenue_per_wash.value}`,
        percentage: data.avg_revenue_per_wash.growth > 0 ? `+${data.avg_revenue_per_wash.growth}%` : `${data.avg_revenue_per_wash.growth}%`,
        periodText,
        gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
        icon: 'assets/images/analytics-icon',
        tooltip: 'Average revenue earned per car wash in the selected period.'
      },
      {
        title: 'Upsell Conversion',
        value: `${data.subscription_count.value.toLocaleString()}%`,
        percentage: data.subscription_count.growth > 0 ? `+${data.subscription_count.growth}%` : `${data.subscription_count.growth}%`,
        periodText,
        gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
        icon: 'assets/images/analytics-icon',
        tooltip: 'Percentage of car washes that resulted in an upsell during the selected period.'
      }
    ];
  }

  private mapCustomerStatsToCards(data: DashboardCustomerStatisticsApiResponse): DashboardStatData[] {
    return [
      {
        title: 'Total Active Members',
        value: data.active_customers === 0 ? '-' : data.active_customers.toLocaleString(),
        percentage: data.growth ? (Number(data.growth) > 0 ? `+${data.growth}%` : `${data.growth}%`) : '',
        periodText: this.getPeriodTextForDisplay(),
        gradient: 'linear-gradient(180deg, #85DF9C 0%, #48A55F 100%)',
        icon: 'assets/images/customers-icon',
        tooltip: 'Number of customers with an active membership.'
      },
      {
        title: 'Customer Satisfaction',
        value: data.customer_satisfaction > 0 ? `${data.customer_satisfaction}/5` : '-',
        percentage: '',
        periodText: 'As of latest update',
        gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
        icon: 'assets/images/customers-icon',
        tooltip: 'Average customer rating based on the latest available feedback.'
      },
      {
        title: 'Membership Renewal',
        value: Number(data.membership_renewal) === 0 ? '-' : `${data.membership_renewal}%`,
        percentage: '',
        periodText: 'As of latest update',
        gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
        icon: 'assets/images/customers-icon',
        tooltip: 'Percentage of customers who have renewed their membership to date.'
      }
    ];
  }

  private mapCustomerStatsToNewVsReturning(data: DashboardCustomerStatisticsApiResponse): NewVsReturningData {
    return {
      title: 'New vs Returning',
      newCustomers: {
        count: data.new_customers === 0 ? '-' : data.new_customers.toString(),
        percentage: data.new_customers_pct
      },
      returningCustomers: {
        count: data.returning_customers === 0 ? '-' : data.returning_customers.toString(),
        percentage: data.returning_customers_pct
      },
      gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
      tooltip: 'Number of new vs returning customers each month.'
    };
  }

  private mapWashCountToCards(data: any): DashboardStatData[] {
    const periodText = this.getPeriodTextForDisplay();
    
    // Calculate bay utilization percentage if data is available
    let bayUtilizationValue = '0%';
    let bayUtilizationProgress = 0;
    let bayUtilizationDetails = '';
    
    if (data.bay_utilization) {
      if (data.bay_utilization.value !== null && data.bay_utilization.value !== undefined) {
        bayUtilizationValue = `${data.bay_utilization.value}%`;
        bayUtilizationProgress = data.bay_utilization.value;
      } else if (data.bay_utilization.total_operating_hours > 0) {
        // Calculate percentage from wash time vs operating hours
        const utilizationPercent = Math.round((data.bay_utilization.total_wash_time / (data.bay_utilization.total_operating_hours * 60)) * 100);
        bayUtilizationValue = `${utilizationPercent}%`;
        bayUtilizationProgress = utilizationPercent;
      }
      
      if (data.bay_utilization.total_wash_time && data.bay_utilization.total_operating_hours) {
        bayUtilizationDetails = `${data.bay_utilization.total_wash_time}/${data.bay_utilization.total_operating_hours * 60} mins`;
      }
    }
    
    return [
      {
        title: 'Total Washes',
        value: data.wash_count ? data.wash_count.toString() : '-',
        percentage: '',
        periodText: periodText,
        gradient: 'linear-gradient(180deg, #85DF9C 0%, #48A55F 100%)',
        icon: 'assets/images/analytics-icon',
        tooltip: 'Total number of car washes completed in the selected time period.'
      },
      {
        title: 'Avg. Washes/Hr',
        value: data.average_washes ? data.average_washes.toString() : '-',
        percentage: '',
        periodText: 'Based on operating hours',
        gradient: 'linear-gradient(180deg, #A3C7FF 0%, #5186D9 100%)',
        icon: 'assets/images/analytics-icon',
        tooltip: 'Average number of car washes completed every hour.'
      },
      {
        title: 'Bay Utilization',
        value: (bayUtilizationValue === '0%' || bayUtilizationValue === '0') ? '-' : bayUtilizationValue,
        percentage: '',
        periodText: bayUtilizationDetails,
        gradient: 'linear-gradient(180deg, #AFA5F6 0%, #8878F2 100%)',
        icon: 'assets/images/analytics-icon',
        showProgressBar: true,
        progressPercentage: bayUtilizationProgress,
        tooltip: 'Percentage of total washing capacity used across available bays.'
      },
      {
        title: 'Popular Service',
        value: data.popular_service?.package_name || '-',
        percentage: '',
        periodText: data.popular_service?.order_percentage ? `${data.popular_service.order_percentage}% of all services` : '',
        gradient: 'linear-gradient(180deg, #8ED9F6 0%, #49A3D7 100%)',
        icon: 'assets/images/analytics-icon',
        tooltip: 'The most frequently purchased wash service by customers.'
      }
    ];
  }

  initChartData() {
    // Initialize Donut Chart Data
    this.revenueByServiceData = {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: [
            '#76DB9B', // Basic Wash - Green
            '#FF8780', // Premium Wash - Red/Pink
            '#8183F4', // Detail Service - Blue
            '#C996FA', // Membership - Purple
            '#F38EC0'  // Add-ons - Pink
          ],
          borderWidth: 0,
          cutout: '60%'
        }
      ]
    };

    this.revenueByServiceOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed;
              const dataset = context.dataset;
              
              // Calculate total of all data points
              const total = dataset.data.reduce((sum: number, value: number) => sum + value, 0);
              
              // Calculate percentage of total
              const percentageOfTotal = total > 0 ? (currentValue / total) * 100 : 0;
              
              return `${context.label}: ${currentValue} (${percentageOfTotal.toFixed(1)}% )`;
            }
          }
        }
      },
      responsive: true,
      maintainAspectRatio: false
    };

    // Initialize Line Chart Data
    const revenueInitialData = [20, 45, 38, 65, 90, 75, 85];
    const revenueDynamicMax = this.calculateDynamicMax(revenueInitialData);
    
    this.revenueTrendData = {
      labels: ['12 am', '1 am', '2 am', '3 am', '4 am', '5 am', '6 am'],
      datasets: [
        {
          label: 'Revenue',
          data: revenueInitialData,
          borderColor: '#0CF0BB',
          backgroundColor: 'rgba(41, 245, 150, 0.2)',
          borderWidth: 1,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#0CF0BB',
          pointBorderColor: '#0CF0BB',
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#0CF0BB',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    };

    this.revenueTrendOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataIndex = context.dataIndex;
              const dataset = context.dataset;
              const timeLabel = context.label;
              
              // Calculate percentage change from previous data point
              if (dataIndex > 0 && dataset.data[dataIndex - 1] !== undefined) {
                const previousValue = dataset.data[dataIndex - 1];
                const change = currentValue - previousValue;
                const percentageChange = previousValue !== 0 ? (change / previousValue) * 100 : 0;
                
                if (percentageChange > 0) {
                  return `${timeLabel}: $${currentValue.toLocaleString()} (+${percentageChange.toFixed(1)}%)`;
                } else if (percentageChange < 0) {
                  return `${timeLabel}: $${currentValue.toLocaleString()} (${percentageChange.toFixed(1)}%)`;
                } else {
                  return `${timeLabel}: $${currentValue.toLocaleString()} (0%)`;
                }
              }
              
              return `${timeLabel}: $${currentValue.toLocaleString()}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            }
          }
        },
        y: {
          position: 'left',
          grid: {
            color: 'rgba(0, 0, 26, 0.15)',
            drawTicks: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            },
            callback: function(value: any) {
              if (value >= 1000) {
                return (value / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
              }
              return value;
            },
            padding: 10,
            maxTicksLimit: 10
          },
          min: 0,
          max: revenueDynamicMax
        }
      },
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index'
      }
    };

    // Initialize Full-width Average Revenue per Team Line Chart
    const avgRevenueInitialData = [12, 18, 22, 28, 35, 40, 46, 52, 60, 68, 75, 84];
    const avgRevenueDynamicMax = this.calculateDynamicMax(avgRevenueInitialData);
    
    this.avgRevenuePerTeamData = {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: 'Avg. revenue/team',
          data: avgRevenueInitialData,
          borderColor: '#FF8780',
          backgroundColor: 'rgba(255, 135, 128, 0.15)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#FF8780',
          pointBorderColor: '#FF8780',
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#FF8780',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    };

    this.avgRevenuePerTeamOptions = {
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataIndex = context.dataIndex;
              const dataset = context.dataset;
              const timeLabel = context.label;
              
              // Calculate percentage change from previous data point
              if (dataIndex > 0 && dataset.data[dataIndex - 1] !== undefined) {
                const previousValue = dataset.data[dataIndex - 1];
                const change = currentValue - previousValue;
                const percentageChange = previousValue !== 0 ? (change / previousValue) * 100 : 0;
                
                if (percentageChange > 0) {
                  return `${timeLabel}: $${currentValue}k (+${percentageChange.toFixed(1)}%)`;
                } else if (percentageChange < 0) {
                  return `${timeLabel}: $${currentValue}k (${percentageChange.toFixed(1)}%)`;
                } else {
                  return `${timeLabel}: $${currentValue}k (0%)`;
                }
              }
              
              return `${timeLabel}: $${currentValue}k`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#555963',
            font: { family: 'Inter', size: 12, weight: 500 }
          }
        },
        y: {
          position: 'left',
          grid: { color: 'rgba(0, 0, 26, 0.15)', drawTicks: false },
          border: { display: false },
          ticks: {
            color: '#555963',
            font: { family: 'Inter', size: 12, weight: 500 },
            padding: 4,
            callback: function(value: any) { return '$' + value ; }
          },
          min: 0,
          max: avgRevenueDynamicMax
        }
      },
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' }
    };

    // Initialize Customer Dashboard Charts
    this.initCustomerCharts();
    
    // Initialize Car Wash Dashboard Charts
    this.initCarWashCharts();
    
    // Initialize Campaign Management Dashboard Charts
    this.initCampaignCharts();
  }

  initCustomerCharts() {
    // New vs Returning Customers Trend Chart
    this.newVsReturningTrendData = {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: 'New customers',
          data: [800, 950, 750, 1100, 1300, 1150, 1400, 1200, 1350, 1500, 1250, 1600],
          borderColor: '#8183F4',
          backgroundColor: 'rgba(129, 131, 244, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#8183F4',
          pointBorderColor: '#8183F4',
          pointRadius: 4,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#8183F4',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        },
        {
          label: 'Returning customers',
          data: [600, 800, 650, 900, 1000, 850, 1100, 950, 1050, 1200, 1000, 1300],
          borderColor: '#FF8780',
          backgroundColor: 'rgba(255, 135, 128, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#FF8780',
          pointBorderColor: '#FF8780',
          pointRadius: 4,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#FF8780',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    };

    this.newVsReturningTrendOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataIndex = context.dataIndex;
              const dataset = context.dataset;
              
              // Calculate percentage change from previous data point
              if (dataIndex > 0 && dataset.data[dataIndex - 1] !== undefined) {
                const previousValue = dataset.data[dataIndex - 1];
                const change = currentValue - previousValue;
                const percentageChange = previousValue !== 0 ? (change / previousValue) * 100 : 0;
                
                if (percentageChange > 0) {
                  return `${context.dataset.label}: ${currentValue} (+${percentageChange.toFixed(1)}%)`;
                } else if (percentageChange < 0) {
                  return `${context.dataset.label}: ${currentValue} (${percentageChange.toFixed(1)}%)`;
                } else {
                  return `${context.dataset.label}: ${currentValue} (0%)`;
                }
              }
              
              return `${context.dataset.label}: ${currentValue}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            }
          }
        },
        y: {
          position: 'right',
          grid: {
            color: 'rgba(0, 0, 26, 0.15)',
            drawTicks: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            },
            padding: 10,
            stepSize: 400
          },
          min: 0,
          max: this.calculateDynamicMax([[800, 950, 750, 1100, 1300, 1150, 1400, 1200, 1350, 1500, 1250, 1600], [600, 800, 650, 900, 1000, 850, 1100, 950, 1050, 1200, 1000, 1300]])
        }
      },
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: true,
        mode: 'nearest'
      }
    };

    // Customer Visit Frequency Donut Chart
    this.visitFrequencyData = {
      labels: ['7+ visits', '4-6 visits', '2-3 visits', '1 visit'],
      datasets: [
        {
          data: [35, 28, 22, 15],
          backgroundColor: [
            '#8183F4', // 7+ visits - Blue
            '#FF8780', // 4-6 visits - Red/Pink  
            '#F2D066', // 2-3 visits - Yellow
            '#76DB9B'  // 1 visit - Green
          ],
          borderWidth: 0,
          cutout: '60%'
        }
      ]
    };

    this.visitFrequencyOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed;
              const dataset = context.dataset;
              
              // Calculate total of all data points
              const total = dataset.data.reduce((sum: number, value: number) => sum + value, 0);
              
              // Calculate percentage of total
              const percentageOfTotal = total > 0 ? (currentValue / total) * 100 : 0;
              
              return `${context.label}: ${currentValue} (${percentageOfTotal.toFixed(1)}% )`;
            }
          }
        }
      },
      responsive: true,
      maintainAspectRatio: false
    };

    // Monthly Customer Acquisition Bar Chart
    this.monthlyAcquisitionData = {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: 'New customers',
          data: [1200, 1350, 980, 1450, 1600, 1250, 1700, 1400, 1550, 1800, 1300, 1900],
          backgroundColor: '#8183F4',
          borderRadius: 2,
          borderSkipped: false,
          maxBarThickness: 34
        },
        {
          label: 'Returning customers',
          data: [800, 950, 650, 1100, 1200, 850, 1300, 950, 1050, 1400, 1000, 1300],
          backgroundColor: '#FF8780',
          borderRadius: 2,
          borderSkipped: false,
          maxBarThickness: 34
        }
      ]
    };

    this.monthlyAcquisitionOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataIndex = context.dataIndex;
              const dataset = context.dataset;
              
              // Calculate percentage change from previous data point
              if (dataIndex > 0 && dataset.data[dataIndex - 1] !== undefined) {
                const previousValue = dataset.data[dataIndex - 1];
                const change = currentValue - previousValue;
                const percentageChange = previousValue !== 0 ? (change / previousValue) * 100 : 0;
                
                if (percentageChange > 0) {
                  return `${context.dataset.label}: ${currentValue} (+${percentageChange.toFixed(1)}%)`;
                } else if (percentageChange < 0) {
                  return `${context.dataset.label}: ${currentValue} (${percentageChange.toFixed(1)}%)`;
                } else {
                  return `${context.dataset.label}: ${currentValue} (0%)`;
                }
              }
              
              return `${context.dataset.label}: ${currentValue}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            }
          }
        },
        y: {
          position: 'left',
          grid: {
            color: 'rgba(0, 0, 26, 0.15)',
            drawTicks: false
          },
          border: {
            display: false,
            dash: [2, 2]
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            },
            padding: 4,
            stepSize: 400
          },
          min: 0,
          max: this.calculateDynamicMax([[1200, 1350, 980, 1450, 1600, 1250, 1700, 1400, 1550, 1800, 1300, 1900], [800, 950, 650, 1100, 1200, 850, 1300, 950, 1050, 1400, 1000, 1300]])
        }
      },
      responsive: true,
      maintainAspectRatio: false,
             interaction: {
         intersect: true,
         mode: 'nearest'
       },
      elements: {
        bar: {
          borderRadius: 2
        }
      }
    };
  }

  initCarWashCharts() {
    // Washes by Hour Line Chart - Initialize with empty data, will be loaded from API
    this.washesByHourData = {
      labels: [],
      datasets: [
        {
          label: 'Washes',
          data: [],
          borderColor: '#0CF0BB',
          backgroundColor: 'rgba(41, 245, 150, 0.2)',
          borderWidth: 1,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#0CF0BB',
          pointBorderColor: '#0CF0BB',
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#0CF0BB',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    };

    this.washesByHourOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataIndex = context.dataIndex;
              const dataset = context.dataset;
              const timeLabel = context.label;
              
              // Calculate percentage change from previous data point
              if (dataIndex > 0 && dataset.data[dataIndex - 1] !== undefined) {
                const previousValue = dataset.data[dataIndex - 1];
                const change = currentValue - previousValue;
                const percentageChange = previousValue !== 0 ? (change / previousValue) * 100 : 0;
                
                if (percentageChange > 0) {
                  return `${timeLabel}: ${currentValue} washes (+${percentageChange.toFixed(1)}%)`;
                } else if (percentageChange < 0) {
                  return `${timeLabel}: ${currentValue} washes (${percentageChange.toFixed(1)}%)`;
                } else {
                  return `${timeLabel}: ${currentValue} washes (0%)`;
                }
              }
              
              return `${timeLabel}: ${currentValue} washes`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            }
          }
        },
        y: {
          position: 'left',
          grid: {
            color: 'rgba(0, 0, 26, 0.15)',
            drawTicks: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            },
            padding: 10,
            stepSize: 5
          },
          min: 0,
          max: 25
        }
      },
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index'
      }
    };

    // Washes by Service Type Donut Chart - Initialize with empty data, will be loaded from API
    this.washesByServiceTypeData = {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: [
            '#76DB9B', // Basic Wash - Green
            '#FF8780', // Premium Wash - Red/Pink
            '#8183F4', // Deluxe Wash - Blue
            '#C996FA'  // Full Detail - Purple
          ],
          borderWidth: 0,
          cutout: '60%'
        }
      ]
    };
    
    // Load real data from API
    if (this.selectedLocation) {
      this.loadWashesByServiceType();
      this.loadWashCountTrend();
    }

    this.washesByServiceTypeOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed;
              const dataset = context.dataset;
              
              // Calculate total of all data points
              const total = dataset.data.reduce((sum: number, value: number) => sum + value, 0);
              
              // Calculate percentage of total
              const percentageOfTotal = total > 0 ? (currentValue / total) * 100 : 0;
              
              return `${context.label}: ${currentValue} (${percentageOfTotal.toFixed(1)}% )`;
            }
          }
        }
      },
      responsive: true,
      maintainAspectRatio: false
    };
  }

  initCampaignCharts() {
    // Campaign Performance Trend Line Chart
    const performanceData = [5, 8, 12, 9, 15];
    const dynamicMax = this.calculateDynamicMax(performanceData);
    
    this.campaignPerformanceTrendData = {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
      datasets: [
        {
          label: 'Performance',
          data: performanceData,
          borderColor: '#0CF0BB',
          backgroundColor: 'rgba(41, 245, 150, 0.2)',
          borderWidth: 1,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#0CF0BB',
          pointBorderColor: '#0CF0BB',
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#0CF0BB',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    };

    this.campaignPerformanceTrendOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataIndex = context.dataIndex;
              const dataset = context.dataset;
              const timeLabel = context.label;
              
              // Calculate percentage change from previous data point
              if (dataIndex > 0 && dataset.data[dataIndex - 1] !== undefined) {
                const previousValue = dataset.data[dataIndex - 1];
                const change = currentValue - previousValue;
                const percentageChange = previousValue !== 0 ? (change / previousValue) * 100 : 0;
                
                if (percentageChange > 0) {
                  return `${timeLabel}: ${currentValue}% (+${percentageChange.toFixed(1)}%)`;
                } else if (percentageChange < 0) {
                  return `${timeLabel}: ${currentValue}% (${percentageChange.toFixed(1)}%)`;
                } else {
                  return `${timeLabel}: ${currentValue}% (0%)`;
                }
              }
              
              return `${timeLabel}: ${currentValue}%`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            }
          }
        },
        y: {
          position: 'left',
          grid: {
            color: 'rgba(0, 0, 26, 0.15)',
            drawTicks: false
          },
          border: {
            display: false
          },
          ticks: {
            color: '#555963',
            font: {
              family: 'Inter',
              size: 12,
              weight: 500
            },
            callback: function(value: any) {
              return value + '%';
            },
            padding: 10,
            stepSize: Math.ceil(dynamicMax / 5)
          },
          min: 0,
          max: dynamicMax
        }
      },
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index'
      }
    };

    // Campaign Funnel Chart as line with filled background (to match Campaign Performance Trend styling)
    this.campaignFunnelData = {
      labels: ['Sent', 'Opened', 'Conversions'],
      datasets: [
        {
          label: 'Campaign Funnel',
          data: [5000, 2200, 380],
          borderColor: '#7D22D8',
          backgroundColor: 'rgba(125, 34, 216, 0.15)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#7D22D8',
          pointBorderColor: '#7D22D8',
          pointRadius: 4,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#7D22D8',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    };

    this.campaignFunnelOptions = {
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#4A5568',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#4A5568',
          borderWidth: 0,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            title: function() {
              return '';
            },
            label: function(context: any) {
              const currentValue = context.parsed.y;
              const dataset = context.dataset;
              
              // Calculate total of all data points
              const total = dataset.data.reduce((sum: number, value: number) => sum + value, 0);
              
              // Calculate percentage of total
              const percentageOfTotal = total > 0 ? (currentValue / total) * 100 : 0;
              
              return `${context.label}: ${currentValue.toLocaleString()} (${percentageOfTotal.toFixed(1)}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#555963',
            font: { family: 'Inter', size: 12, weight: 500 }
          }
        },
        y: {
          display: false,
          grid: { display: false },
          border: { display: false }
        }
      },
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      layout: { padding: { top: 10, bottom: 10, left: 10, right: 10 } }
    };
  }
}
