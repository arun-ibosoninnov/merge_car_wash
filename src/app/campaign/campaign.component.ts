import { Component } from '@angular/core';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { TabItem, TabViewComponent } from '../components/tab-view/tab-view.component';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { CampaignMetricsComponent } from './campaign-metrics/campaign-metrics.component';
import { CampaignStatsComponent } from './campaign-stats/campaign-stats.component';
import { CampaignHeaderComponent } from './campaign-header/campaign-header.component';
import { CampaignToolbarComponent } from './campaign-toolbar/campaign-toolbar.component';
import { CampaignFilterOptions } from './campaign-filter-modal/campaign-filter-modal.component';
import { CampaignTableComponent } from './campaign-table/campaign-table.component';

@Component({
  selector: 'app-campaign',
  imports: [SideNavComponent, HeaderComponent, TabViewComponent, CommonModule, ChartModule, CampaignMetricsComponent, CampaignStatsComponent, CampaignHeaderComponent, CampaignToolbarComponent, CampaignTableComponent],
  templateUrl: './campaign.component.html',
  styleUrl: './campaign.component.scss'
})
export class CampaignComponent {
  dashboardTabs: TabItem[] = [
    {
      name: 'Campaigns',
      // icon: 'assets/images/sidebar/analytics-icon.svg'
    },
    {
      name: 'Segments', 
      // icon: 'assets/images/customer/user.svg'
    },
   
  ];
  activeTab = 'Campaigns';
  
  // Toolbar properties
  selectedView: 'list' | 'calendar' = 'calendar';
  selectedLocation: string = '';
  activeFilters: CampaignFilterOptions | null = null;

  // Campaign table properties
  campaigns: any[] = [];
  isLoading: boolean = false;

  onTabChange(tabName: string) {
    this.activeTab = tabName;
  }

  onCreateCampaign() {
    // Handle create campaign action
    console.log('Create campaign clicked');
    // TODO: Implement create campaign functionality
  }

  // Campaign table event handlers
  onEditCampaign(campaign: any) {
    console.log('Edit campaign:', campaign);
    // TODO: Implement edit campaign functionality
  }

  onDeleteCampaign(campaign: any) {
    console.log('Delete campaign:', campaign);
    // TODO: Implement delete campaign functionality
  }

  onDuplicateCampaign(campaign: any) {
    console.log('Duplicate campaign:', campaign);
    // TODO: Implement duplicate campaign functionality
  }

  // Toolbar event handlers
  onSearchChange(searchTerm: string) {
    console.log('Search changed:', searchTerm);
    // TODO: Implement search functionality
  }

  onViewChange(view: 'list' | 'calendar') {
    console.log('View changed:', view);
    this.selectedView = view;
    // TODO: Implement view change functionality
  }

  onLocationChange(locations: string[]) {
    console.log('Location changed:', locations);
    // TODO: Implement location change functionality
  }

  onFilterClick() {
    console.log('Filter clicked');
    // TODO: Implement filter functionality
  }

  onFiltersApplied(filters: CampaignFilterOptions) {
    console.log('Filters applied:', filters);
    this.activeFilters = filters;
    // TODO: Implement filter application
  }

  onFiltersCleared() {
    console.log('Filters cleared');
    this.activeFilters = null;
    // TODO: Implement filter clearing
  }

  onLocationSelectionFromModal(locationLabels: string[]) {
    console.log('Location selection from modal:', locationLabels);
    // TODO: Implement location selection from modal
  }
}
