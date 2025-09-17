import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-appointments-cards',
  standalone: true,
  imports: [NgClass],
  templateUrl: './appointments-cards.component.html',
  styleUrl: './appointments-cards.component.scss'
})
export class AppointmentsCardsComponent {
  @Input() title: string = '';
  @Input() count: string = '';
  @Input() cardClass: string = '';
}
