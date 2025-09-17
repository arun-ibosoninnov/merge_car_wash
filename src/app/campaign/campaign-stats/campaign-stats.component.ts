import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface CampaignStat {
  title: string;
  value: string;
  color: string;
  iconColor: string;
  backgroundImage: string;
}

@Component({
  selector: 'app-campaign-stats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-stats.component.html',
  styleUrl: './campaign-stats.component.scss'
})
export class CampaignStatsComponent {
  campaignStats: CampaignStat[] = [
    {
      title: 'Total Campaigns',
      value: '07',
      color: '#73A0E9',
      iconColor: '#8FB7F6',
      backgroundImage: ''
    },
    {
      title: 'Active Campaigns',
      value: '05',
      color: '#B473E9',
      iconColor: '#B473E9',
      backgroundImage: ''
    },
    {
      title: 'Scheduled Campaigns',
      value: '02',
      color: '#E973C6',
      iconColor: '#E973C6',
      backgroundImage: ''
    },
    {
      title: 'Completed Campaigns',
      value: '02',
      color: '#E4A167',
      iconColor: '#EAA468',
      backgroundImage: ''
    }
  ];
}
