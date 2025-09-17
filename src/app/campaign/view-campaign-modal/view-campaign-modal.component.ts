import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { CampaignOverviewComponent } from '../campaign-overview/campaign-overview.component';
import { CampaignOffersComponent } from '../campaign-offers/campaign-offers.component';
import { CampaignContentComponent } from '../campaign-content/campaign-content.component';
import { CampaignGoalsComponent } from '../campaign-goals/campaign-goals.component';
import { CampaignScheduleComponent } from '../campaign-schedule/campaign-schedule.component';

interface Campaign {
  id: string;
  campaign_name: string;
  status: string;
  location: string;
  location_list?: string[];
  user_segment: string;
  promo_code: string;
  start_date: string;
  platforms: string[];
  performance: {
    impressions: string;
    clicks: string;
    conversions: string;
    revenue: string;
  };
  goals: {
    car_wash_booked: string;
    subscription_purchased: string;
    offer_used: string;
    more_goals: string;
  };
  created_at: string;
  updated_at: string;
}

interface Tab {
  id: string;
  label: string;
  icon: string;
  active: boolean;
}

@Component({
  selector: 'app-view-campaign-modal',
  standalone: true,
  imports: [CommonModule, ButtonModule, CampaignOverviewComponent, CampaignOffersComponent, CampaignContentComponent, CampaignGoalsComponent, CampaignScheduleComponent],
  templateUrl: './view-campaign-modal.component.html',
  styleUrls: ['./view-campaign-modal.component.scss']
})
export class ViewCampaignModalComponent implements OnInit {
  @Input() campaign: Campaign | null = null;
  @Input() visible: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() edit = new EventEmitter<Campaign>();

  tabs: Tab[] = [
    { id: 'overview', label: 'Overview', icon: 'clipboard-list', active: true },
    { id: 'offers', label: 'Offers', icon: 'tag', active: false },
    { id: 'content', label: 'Content', icon: 'pencil', active: false },
    { id: 'goals', label: 'Goals', icon: 'target', active: false },
    { id: 'schedule', label: 'Schedule', icon: 'calendar', active: false }
  ];

  activeTab: string = 'overview';

  ngOnInit(): void {
    // Initialize with overview tab active
    this.setActiveTab('overview');
  }

  onClose(): void {
    this.close.emit();
  }

  onEdit(): void {
    if (this.campaign) {
      this.edit.emit(this.campaign);
    }
  }

  setActiveTab(tabId: string): void {
    this.activeTab = tabId;
    this.tabs.forEach(tab => {
      tab.active = tab.id === tabId;
    });
  }

  getStatusDisplay(status: string): string {
    const statusMap: { [key: string]: string } = {
      'active': 'Active',
      'scheduled': 'Scheduled',
      'stopped': 'Stopped',
      'completed': 'Completed',
      'draft': 'Draft',
      'archived': 'Archived',
      'paused': 'Paused'
    };
    return statusMap[status] || status;
  }

  getStatusClass(status: string): string {
    const statusClassMap: { [key: string]: string } = {
      'active': 'status-active',
      'scheduled': 'status-scheduled',
      'stopped': 'status-stopped',
      'completed': 'status-completed',
      'draft': 'status-draft',
      'archived': 'status-archived',
      'paused': 'status-paused'
    };
    return statusClassMap[status] || '';
  }
}
