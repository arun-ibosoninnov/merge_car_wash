import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-success-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="success-toast" 
         [class.show]="show && !isHiding" 
         [class.hide]="isHiding"
         *ngIf="show || isHiding">
      <div class="toast-content">
        <div class="border-left"></div>
        <div class="toast-body">
          <div class="icon">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12.5 3.5L5 11L1.5 7.5" stroke="#1EA97C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="message-content">
            <div class="title">{{ title }}</div>
            <div class="message">{{ message }}</div>
          </div>
          <div class="close-icon" (click)="onClose()">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="#1EA97C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./success-toast.component.scss']
})
export class SuccessToastComponent implements OnChanges {
  @Input() show: boolean = false;
  @Input() title: string = 'Checked In!';
  @Input() message: string = "You're now clocked in and ready.";
  @Input() type: 'checkin' | 'checkout' = 'checkin';
  @Output() close = new EventEmitter<void>();

  isHiding: boolean = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['show'] && !changes['show'].currentValue && changes['show'].previousValue) {
      // Toast is being hidden, trigger hide animation
      this.isHiding = true;
      setTimeout(() => {
        this.isHiding = false;
        this.close.emit();
      }, 300); // Match the animation duration
    }
  }

  onClose(): void {
    this.isHiding = true;
    setTimeout(() => {
      this.isHiding = false;
      this.close.emit();
    }, 300); // Match the animation duration
  }
}
