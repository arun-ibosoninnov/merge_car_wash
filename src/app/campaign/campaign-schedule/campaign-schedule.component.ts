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

interface ScheduleItem {
  id: string;
  title: string;
  description: string;
  type: 'email' | 'text' | 'social' | 'ad';
  scheduledDate: string;
  scheduledTime: string;
  status: 'scheduled' | 'sent' | 'failed' | 'cancelled';
  platform: string;
  targetAudience: string;
}

@Component({
  selector: 'app-campaign-schedule',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-schedule.component.html',
  styleUrls: ['./campaign-schedule.component.scss']
})
export class CampaignScheduleComponent {
  @Input() campaign!: Campaign;

  // Mock schedule data - in real implementation, this would come from the campaign data
  scheduleItems: ScheduleItem[] = [
    {
      id: '1',
      title: 'Welcome Email Campaign',
      description: 'Initial welcome email sent to new subscribers',
      type: 'email',
      scheduledDate: '26 April, 2025',
      scheduledTime: '09:00 AM',
      status: 'sent',
      platform: 'Email',
      targetAudience: 'New Users'
    },
    {
      id: '2',
      title: 'Follow-up SMS',
      description: 'Reminder SMS for users who haven\'t opened the email',
      type: 'text',
      scheduledDate: '27 April, 2025',
      scheduledTime: '02:00 PM',
      status: 'scheduled',
      platform: 'SMS',
      targetAudience: 'Non-openers'
    },
    {
      id: '3',
      title: 'Facebook Ad Launch',
      description: 'Launch Facebook advertising campaign',
      type: 'social',
      scheduledDate: '28 April, 2025',
      scheduledTime: '10:00 AM',
      status: 'scheduled',
      platform: 'Facebook',
      targetAudience: 'Lookalike Audience'
    },
    {
      id: '4',
      title: 'Google Ads Campaign',
      description: 'Start Google search and display ads',
      type: 'ad',
      scheduledDate: '29 April, 2025',
      scheduledTime: '08:00 AM',
      status: 'scheduled',
      platform: 'Google Ads',
      targetAudience: 'High-intent Keywords'
    },
    {
      id: '5',
      title: 'Mid-campaign Email',
      description: 'Follow-up email with additional offers',
      type: 'email',
      scheduledDate: '2 May, 2025',
      scheduledTime: '11:00 AM',
      status: 'scheduled',
      platform: 'Email',
      targetAudience: 'Active Users'
    }
  ];

  getTypeIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'email': 'email',
      'text': 'message',
      'social': 'share',
      'ad': 'target'
    };
    return iconMap[type] || 'calendar';
  }

  getTypeDisplay(type: string): string {
    const typeMap: { [key: string]: string } = {
      'email': 'Email',
      'text': 'SMS',
      'social': 'Social Media',
      'ad': 'Advertisement'
    };
    return typeMap[type] || type;
  }

  getStatusClass(status: string): string {
    const statusClassMap: { [key: string]: string } = {
      'scheduled': 'status-scheduled',
      'sent': 'status-sent',
      'failed': 'status-failed',
      'cancelled': 'status-cancelled'
    };
    return statusClassMap[status] || '';
  }

  getStatusDisplay(status: string): string {
    const statusMap: { [key: string]: string } = {
      'scheduled': 'Scheduled',
      'sent': 'Sent',
      'failed': 'Failed',
      'cancelled': 'Cancelled'
    };
    return statusMap[status] || status;
  }

  getUpcomingItems(): ScheduleItem[] {
    return this.scheduleItems.filter(item => item.status === 'scheduled');
  }

  getCompletedItems(): ScheduleItem[] {
    return this.scheduleItems.filter(item => item.status === 'sent');
  }
}
