import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-team-members',
  standalone: true,
  imports: [CommonModule, TableModule],
  templateUrl: './team-members.component.html',
  styleUrls: ['./team-members.component.scss']
})
export class TeamMembersComponent {
  teamMembers = [
    {
      name: 'Invoice #001',
      date: 'January 7, 2025',
      plan: 'Way 360 Car Wash',
      amount: '$100'
    },
    {
      name: 'Invoice #002',
      date: 'January 7, 2025',
      plan: 'Way 360 Car Wash',
      amount: '$100'
    },
    {
      name: 'Invoice #003',
      date: 'January 7, 2025',
      plan: 'Way 360 Car Wash',
      amount: '$100'
    }
  ];

  constructor() { }
}
