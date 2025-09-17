import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-collapsible-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './collapsible-card.component.html',
  styleUrls: ['./collapsible-card.component.scss'],
})
export class CollapsibleCardComponent {
  @Input() title: string = '';
  @Input() isCollapsed: boolean = false;
  @Input() showEditButton: boolean = false;
  @Input() isPasswordCard: boolean = false;
  @Input() isFixedOpen: boolean = false;
  @Output() collapsedChange = new EventEmitter<boolean>();
  @Output() editClicked = new EventEmitter<boolean>();

  isEditing: boolean = false;

  onHeaderClick(): void {
    if (this.isFixedOpen) {
      return; // Don't allow collapsing when fixed open
    }
    this.isCollapsed = !this.isCollapsed;
    this.collapsedChange.emit(this.isCollapsed);
  }

  onEditClick(event: MouseEvent): void {
    event.stopPropagation();
    this.isEditing = true;
    this.editClicked.emit(this.isEditing);
  }

  public showEditButtonAgain(): void {
    this.isEditing = false;
  }
  onEditClickpassword(event: MouseEvent): void {
    event.stopPropagation();
    this.isEditing = true;
    this.editClicked.emit(this.isEditing);
    this.isCollapsed = false;
  }
  
}
