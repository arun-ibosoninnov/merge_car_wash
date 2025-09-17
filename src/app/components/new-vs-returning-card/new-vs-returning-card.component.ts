import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TooltipModule } from 'primeng/tooltip';
import { NewVsReturningData } from '../../shared/types';

@Component({
  selector: 'app-new-vs-returning-card',
  standalone: true,
  imports: [CommonModule, TooltipModule],
  templateUrl: './new-vs-returning-card.component.html',
  styleUrls: ['./new-vs-returning-card.component.scss']
})
export class NewVsReturningCardComponent {
  @Input() data!: NewVsReturningData;

  // More reliable mobile/tablet detection
  get isMobileOrTablet(): boolean {
    // Check for user agent patterns
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    
    // Check screen size (common mobile/tablet breakpoints)
    const isSmallScreen = window.matchMedia('(max-width: 1024px)').matches;
    
    // Check for touch with screen size consideration
    const isTouchWithSmallScreen = (
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) && 
      isSmallScreen
    );
    
    // Check for specific mobile/tablet indicators
    const hasMobileUA = mobileRegex.test(userAgent);
    
    // Combine checks for better accuracy
    return hasMobileUA || isTouchWithSmallScreen;
  }

  // For backward compatibility, keeping the old property name
  get isTouch(): boolean {
    return this.isMobileOrTablet;
  }
}
