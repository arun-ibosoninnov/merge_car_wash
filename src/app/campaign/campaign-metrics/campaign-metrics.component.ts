import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TooltipModule } from 'primeng/tooltip';

export interface CampaignMetric {
  title: string;
  primaryValue: string;
  secondaryValue: string;
  primaryLabel: string;
  secondaryLabel: string;
  primaryChange?: string;
  secondaryChange?: string;
  gradient: string;
  tooltip: string;
}

@Component({
  selector: 'app-campaign-metrics',
  standalone: true,
  imports: [CommonModule, TooltipModule],
  templateUrl: './campaign-metrics.component.html',
  styleUrl: './campaign-metrics.component.scss'
})
export class CampaignMetricsComponent {
  isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  
  @Input() metrics: CampaignMetric[] = [
    {
      title: 'Spend vs Gain',
      primaryValue: '$704',
      secondaryValue: '$1,874',
      primaryLabel: 'this month',
      secondaryLabel: 'this month',
      primaryChange: '+18%',
      secondaryChange: '+18%',
      gradient: 'linear-gradient(180deg, rgba(133, 223, 156, 1) 0%, rgba(72, 165, 95, 1) 100%)',
      tooltip: 'Shows the comparison between campaign spending and revenue generated. Higher gain relative to spend indicates better campaign efficiency.'
    },
    {
      title: 'Messages Sent',
      primaryValue: '2k',
      secondaryValue: '2.5k',
      primaryLabel: 'Emails',
      secondaryLabel: 'Text Messages',
      gradient: 'linear-gradient(180deg, rgba(163, 199, 255, 1) 0%, rgba(81, 134, 217, 1) 100%)',
      tooltip: 'Total number of marketing messages sent through email and SMS channels. Track your outreach volume across different communication methods.'
    },
    {
      title: 'Conversion Metrics',
      primaryValue: '3.2%',
      secondaryValue: '269%',
      primaryLabel: 'Conversion Rate',
      secondaryLabel: 'ROI',
      gradient: 'linear-gradient(180deg, rgba(175, 165, 246, 1) 0%, rgba(136, 120, 242, 1) 100%)',
      tooltip: 'Conversion rate shows the percentage of recipients who took the desired action. ROI indicates the return on investment for your campaign spend.'
    },
    {
      title: 'Engagement Metrics',
      primaryValue: '24.3%',
      secondaryValue: '269%',
      primaryLabel: 'Avg. Open Rate',
      secondaryLabel: 'Avg. Click Rate',
      gradient: 'linear-gradient(180deg, rgba(142, 217, 246, 1) 0%, rgba(73, 163, 215, 1) 100%)',
      tooltip: 'Open rate measures how many recipients opened your emails. Click rate shows the percentage who clicked on links within the messages.'
    }
  ];
}
