import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-campaign-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-header.component.html',
  styleUrl: './campaign-header.component.scss'
})
export class CampaignHeaderComponent {
  @Output() createCampaign = new EventEmitter<void>();

  onCreateCampaign(): void {
    this.createCampaign.emit();
  }
}