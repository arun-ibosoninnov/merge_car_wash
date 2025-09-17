import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-package-cards',
  standalone: true,
  imports: [NgClass],
  templateUrl: './package-cards.component.html',
  styleUrl: './package-cards.component.scss'
})
export class PackageCardsComponent {
  @Input() title: string = '';
  @Input() count: string = '';
  @Input() cardClass: string = '';
}
