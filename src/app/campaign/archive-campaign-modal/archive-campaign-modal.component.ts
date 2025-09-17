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
  selector: 'app-archive-campaign-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './archive-campaign-modal.component.html',
  styleUrls: ['./archive-campaign-modal.component.scss']
})
export class ArchiveCampaignModalComponent {
  @Input() campaign: Campaign | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() confirmArchive = new EventEmitter<Campaign>();

  onClose(): void {
    this.close.emit();
  }

  onConfirmArchive(): void {
    if (this.campaign) {
      this.confirmArchive.emit(this.campaign);
    }
  }
}
