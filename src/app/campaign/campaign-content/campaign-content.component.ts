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

interface ContentItem {
  id: string;
  type: 'email' | 'text' | 'facebook' | 'google';
  title: string;
  description: string;
  status: 'draft' | 'active' | 'scheduled' | 'sent';
  lastModified: string;
  preview?: string;
}

@Component({
  selector: 'app-campaign-content',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-content.component.html',
  styleUrls: ['./campaign-content.component.scss']
})
export class CampaignContentComponent {
  @Input() campaign!: Campaign;

  // Mock content data - in real implementation, this would come from the campaign data
  contentItems: ContentItem[] = [
    {
      id: '1',
      type: 'email',
      title: 'Welcome Email Template',
      description: 'Email sent to new users with welcome message and first-time discount',
      status: 'active',
      lastModified: '2 days ago',
      preview: 'Welcome to our car wash service! Get 20% off your first wash...'
    },
    {
      id: '2',
      type: 'text',
      title: 'SMS Reminder',
      description: 'Text message reminder for upcoming appointments',
      status: 'scheduled',
      lastModified: '1 week ago',
      preview: 'Reminder: Your car wash appointment is tomorrow at 2 PM...'
    },
    {
      id: '3',
      type: 'facebook',
      title: 'Facebook Ad Creative',
      description: 'Social media advertisement for the summer campaign',
      status: 'draft',
      lastModified: '3 days ago',
      preview: 'Summer Special: 20% off car wash services...'
    },
    {
      id: '4',
      type: 'google',
      title: 'Google Ad Copy',
      description: 'Search advertisement copy for Google Ads',
      status: 'sent',
      lastModified: '5 days ago',
      preview: 'Professional Car Wash Services - Book Now!'
    }
  ];

  getTypeIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'email': 'email',
      'text': 'message',
      'facebook': 'facebook',
      'google': 'search'
    };
    return iconMap[type] || 'file';
  }

  getTypeDisplay(type: string): string {
    const typeMap: { [key: string]: string } = {
      'email': 'Email',
      'text': 'Text Message',
      'facebook': 'Facebook',
      'google': 'Google Ads'
    };
    return typeMap[type] || type;
  }

  getStatusClass(status: string): string {
    const statusClassMap: { [key: string]: string } = {
      'draft': 'status-draft',
      'active': 'status-active',
      'scheduled': 'status-scheduled',
      'sent': 'status-sent'
    };
    return statusClassMap[status] || '';
  }

  getStatusDisplay(status: string): string {
    const statusMap: { [key: string]: string } = {
      'draft': 'Draft',
      'active': 'Active',
      'scheduled': 'Scheduled',
      'sent': 'Sent'
    };
    return statusMap[status] || status;
  }
}
