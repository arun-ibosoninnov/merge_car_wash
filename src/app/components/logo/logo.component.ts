import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  templateUrl: './logo.component.html',
  styleUrl: './logo.component.scss'
})
export class LogoComponent {
  @Input() logoType: 'icon' | 'name' | undefined;

  get logoUrl(): string {
    switch (this.logoType) {
      case 'icon':
        return '/assets/images/logo/logo-small.svg';
      case 'name':
        return '/assets/images/logo/logo.svg';
      default:
        return '/assets/122.png';
    }
  }
}
