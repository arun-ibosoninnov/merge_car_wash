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

interface Goal {
  id: string;
  name: string;
  description: string;
  target: number;
  current: number;
  unit: string;
  status: 'on-track' | 'behind' | 'completed' | 'not-started';
  deadline?: string;
}

@Component({
  selector: 'app-campaign-goals',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-goals.component.html',
  styleUrls: ['./campaign-goals.component.scss']
})
export class CampaignGoalsComponent {
  @Input() campaign!: Campaign;

  // Mock goals data - in real implementation, this would come from the campaign data
  goals: Goal[] = [
    {
      id: '1',
      name: 'Car Wash Bookings',
      description: 'Target number of car wash bookings for this campaign',
      target: 1000,
      current: 800,
      unit: 'bookings',
      status: 'on-track',
      deadline: '30 June, 2025'
    },
    {
      id: '2',
      name: 'Subscription Purchases',
      description: 'Number of monthly subscription plans sold',
      target: 200,
      current: 120,
      unit: 'subscriptions',
      status: 'behind',
      deadline: '15 July, 2025'
    },
    {
      id: '3',
      name: 'Offer Usage',
      description: 'Number of promotional offers redeemed',
      target: 500,
      current: 450,
      unit: 'offers',
      status: 'on-track',
      deadline: '20 July, 2025'
    },
    {
      id: '4',
      name: 'Email Opens',
      description: 'Target email open rate for campaign emails',
      target: 1000,
      current: 1000,
      unit: 'opens',
      status: 'completed',
      deadline: '25 June, 2025'
    },
    {
      id: '5',
      name: 'Social Media Engagement',
      description: 'Total social media interactions and shares',
      target: 5000,
      current: 0,
      unit: 'interactions',
      status: 'not-started',
      deadline: '10 August, 2025'
    }
  ];

  getProgressPercentage(goal: Goal): number {
    return Math.min((goal.current / goal.target) * 100, 100);
  }

  getStatusClass(status: string): string {
    const statusClassMap: { [key: string]: string } = {
      'on-track': 'status-on-track',
      'behind': 'status-behind',
      'completed': 'status-completed',
      'not-started': 'status-not-started'
    };
    return statusClassMap[status] || '';
  }

  getStatusDisplay(status: string): string {
    const statusMap: { [key: string]: string } = {
      'on-track': 'On Track',
      'behind': 'Behind',
      'completed': 'Completed',
      'not-started': 'Not Started'
    };
    return statusMap[status] || status;
  }

  getProgressBarClass(status: string): string {
    const progressClassMap: { [key: string]: string } = {
      'on-track': 'progress-on-track',
      'behind': 'progress-behind',
      'completed': 'progress-completed',
      'not-started': 'progress-not-started'
    };
    return progressClassMap[status] || '';
  }
}
