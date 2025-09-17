import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Campaign {
  id: string;
  campaign_name: string;
  status: string;
  location: string;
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
  selector: 'app-pause-campaign-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pause-campaign-modal.component.html',
  styleUrls: ['./pause-campaign-modal.component.scss']
})
export class PauseCampaignModalComponent {
  @Input() campaign: Campaign | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() confirmPause = new EventEmitter<Campaign>();

  onClose(): void {
    this.close.emit();
  }

  onConfirmPause(): void {
    if (this.campaign) {
      this.confirmPause.emit(this.campaign);
    }
  }
}
