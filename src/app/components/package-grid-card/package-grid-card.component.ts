import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';
@Component({
  selector: 'app-package-grid-card',
  standalone: true,
  imports: [CommonModule, TooltipModule],
  templateUrl: './package-grid-card.component.html',
  styleUrls: ['./package-grid-card.component.scss']
})
export class PackageGridCardComponent implements OnInit, OnChanges {
  @Input() package: any;
  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() duplicate = new EventEmitter<any>();

  activeTab: 'single' | 'subscription' = 'single';

  constructor(private messageService: MessageService) {}

  ngOnInit() {
    this.setDefaultActiveTab();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['package'] && changes['package'].currentValue) {
      this.setDefaultActiveTab();
    }
  }

  // Set the default active tab based on available wash types
  setDefaultActiveTab() {
    if (this.package?.type === 'detailing') {
      return; // No tabs for detailing
    }

    const hasSingle = this.shouldShowSingleTab();
    const hasSubscription = this.shouldShowSubscriptionTab();

    // If only subscription is available, set it as default
    if (!hasSingle && hasSubscription) {
      this.activeTab = 'subscription';
    }
    // If only single is available, set it as default (already is default)
    else if (hasSingle && !hasSubscription) {
      this.activeTab = 'single';
    }
    // If both are available, default to 'single' (already is default)
  }

  editPackage() {
    this.edit.emit(this.package);
  }

  deletePackage() {
    this.delete.emit(this.package);
  }

  duplicatePackage() {
    this.duplicate.emit(this.package);
  }

  switchTab(tab: 'single' | 'subscription') {
    // Check if the selected tab has pricing available
    if (tab === 'single' && (!this.package.single_list_price || 
        this.package.single_list_price === '0' || 
        this.package.single_list_price === '' || 
        parseFloat(this.package.single_list_price) <= 0)) {
      this.messageService.add({ severity: 'info', summary: 'Single wash unavailable!', detail: '"' + this.package.package_name + '" package doesn\'t offer single washes' });
      return;
    }
    
    if (tab === 'subscription' && (!this.package.monthly_list_price || 
        this.package.monthly_list_price === '0' || 
        this.package.monthly_list_price === '' || 
        parseFloat(this.package.monthly_list_price) <= 0)) {
      this.messageService.add({ severity: 'info', summary: 'Unlimited wash unavailable!', detail: '"' + this.package.package_name + '" package does not offer monthly pricing' });
      return;
    }

    this.activeTab = tab;
  }

 

  getCurrentPrice(): string {
    if (this.activeTab === 'single') {
      return this.package.single_list_price || '0';
    } else {
      return this.package.monthly_list_price || '0';
    }
  }

  getStrikeoffPrice(): string | null {
    if (this.activeTab === 'single') {
      return this.package.single_strikeoff_price || null;
    } else {
      return this.package.monthly_strikeoff_price || null;
    }
  }

  getFamilyPlanPrice(): string | null {
    if (!this.package.family_plan) {
      return null;
    }

    const currentPrice = parseFloat(this.getCurrentPrice());
    const discountPercent = parseFloat(this.package.family_discount || '0');
    
    if (currentPrice && discountPercent) {
      // const discountAmount = (currentPrice * discountPercent) / 100;
      const familyPrice = currentPrice - discountPercent;
      return familyPrice.toFixed(2);
    }

    return null;
  }

  getPriceLabel(): string {
    return this.activeTab === 'subscription' ? 'LIST PRICE' : 'LIST PRICE';
  }

  getFamilyPriceLabel(): string {
    return this.activeTab === 'subscription' ? 'FAMILY PLAN PRICE' : 'FAMILY PLAN PRICE';
  }

  getFamilyStrikeoffPrice(): string | null {
    if (!this.package.family_plan) {
      return null;
    }

    const strikeoffPrice = this.getStrikeoffPrice();
    if (!strikeoffPrice) {
      return null;
    }

    const originalStrikeoffPrice = parseFloat(strikeoffPrice);
    const discountAmount = parseFloat(this.package.family_discount || '0');
    
    if (originalStrikeoffPrice && discountAmount) {
      const familyStrikeoffPrice = originalStrikeoffPrice - discountAmount;
      return familyStrikeoffPrice.toFixed(2);
    }

    return strikeoffPrice;
  }

  // Check if single wash tab should be shown
  shouldShowSingleTab(): boolean {
    return this.package.type !== 'detailing' && 
           this.package.wash_types && 
           this.package.wash_types.includes('single_wash');
  }

  // Check if subscription/unlimited tab should be shown
  shouldShowSubscriptionTab(): boolean {
    return this.package.type !== 'detailing' && 
           this.package.wash_types && 
           this.package.wash_types.includes('monthly_membership');
  }

  // Check if any tabs should be shown (for the tab container)
  shouldShowTabs(): boolean {
    return this.shouldShowSingleTab() || this.shouldShowSubscriptionTab();
  }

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
