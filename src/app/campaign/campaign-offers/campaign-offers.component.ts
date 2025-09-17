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

interface Offer {
  id: string;
  name: string;
  description: string;
  discount: string;
  promoCode: string;
  validUntil: string;
  status: 'active' | 'expired' | 'scheduled';
}

@Component({
  selector: 'app-campaign-offers',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-offers.component.html',
  styleUrls: ['./campaign-offers.component.scss']
})
export class CampaignOffersComponent {
  @Input() campaign!: Campaign;

  // Mock offers data - in real implementation, this would come from the campaign data
  offers: Offer[] = [
    {
      id: '1',
      name: 'Summer Special',
      description: 'Get 20% off on your first car wash',
      discount: '20% OFF',
      promoCode: 'SUMMER20',
      validUntil: '30 June, 2025',
      status: 'active'
    },
    {
      id: '2',
      name: 'Weekend Deal',
      description: 'Weekend car wash package with premium service',
      discount: '15% OFF',
      promoCode: 'WEEKEND15',
      validUntil: '15 July, 2025',
      status: 'scheduled'
    },
    {
      id: '3',
      name: 'New User Bonus',
      description: 'Special offer for new customers',
      discount: '25% OFF',
      promoCode: 'NEWUSER25',
      validUntil: '10 May, 2025',
      status: 'expired'
    }
  ];

  getStatusClass(status: string): string {
    const statusClassMap: { [key: string]: string } = {
      'active': 'status-active',
      'scheduled': 'status-scheduled',
      'expired': 'status-expired'
    };
    return statusClassMap[status] || '';
  }

  getStatusDisplay(status: string): string {
    const statusMap: { [key: string]: string } = {
      'active': 'Active',
      'scheduled': 'Scheduled',
      'expired': 'Expired'
    };
    return statusMap[status] || status;
  }
}
