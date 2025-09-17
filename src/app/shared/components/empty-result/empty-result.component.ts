import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-result',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './empty-result.component.html',
  styleUrls: ['./empty-result.component.scss']
})
export class EmptyResultComponent {
  @Input() image = '';
  @Input() title = '';
  @Input() description = '';
  @Input() actionText = '';
  @Input() showAction = false;
  @Input() actionClick: (() => void) | null = null;
}
