import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PackageCardOption {
  id: string;
  label: string;
  description?: string;
  priceLabel: string;
  originalPriceLabel?: string;
  note?: string;
  family_plan?: boolean;
}

@Component({
  selector: 'app-package-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './package-card.component.html',
  styleUrls: ['./package-card.component.scss']
})
export class PackageCardComponent {
  @Input() title: string = '';
  @Input() features: string[] = [];
  @Input() options: PackageCardOption[] = [];
  @Input() selectedOptionId: string | null = null;
  @Output() selectionChange = new EventEmitter<string>();

  onSelect(optionId: string): void {
    this.selectedOptionId = optionId;
    this.selectionChange.emit(optionId);
  }

  trackByFeature(_: number, feature: string): string { return feature; }
  trackByOption(_: number, option: PackageCardOption): string { return option.id; }

  getDescriptionParts(desc?: string): { left: string; right: string } | null {
    if (!desc) return null;
    const parts = desc.split('•');
    if (parts.length < 2) {
      return { left: desc, right: '' };
    }
    return { left: parts[0].trim(), right: parts.slice(1).join('•').trim() };
  }
}


