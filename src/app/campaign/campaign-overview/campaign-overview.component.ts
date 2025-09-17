import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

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

@Component({
  selector: 'app-campaign-overview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-overview.component.html',
  styleUrls: ['./campaign-overview.component.scss']
})
export class CampaignOverviewComponent {
  @Input() campaign!: Campaign;

  getLocationTooltipText(): string {
    if (this.campaign.location_list && this.campaign.location_list.length > 0) {
      return this.campaign.location_list.map(location => `• ${location}`).join('\n');
    }
    return this.campaign.location;
  }
}
