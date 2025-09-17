import {
  Component,
  EventEmitter,
  Output,
  ViewChild,
  ElementRef,
  AfterViewInit,
  HostListener,
  Input,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-profile-settings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile-settings.component.html',
  styleUrls: ['./profile-settings.component.scss'],
})
export class ProfileSettingsComponent implements AfterViewInit {
  @Input() userProfile: { role: string } | null = null;
  @Output() tabChange = new EventEmitter<string>();
  activeTab = 'User Profile';

  @ViewChild('tabContainer') tabContainer!: ElementRef;
  @ViewChild('tabMenu') tabMenu!: ElementRef;

  showLeftScroll = false;
  showRightScroll = false;

  get tabs() {
    return [
      {
        name: 'User Profile',
        icon: 'assets/images/settings-icons/user-cog.svg',
      },
      {
        name: 'Help & Support',
        icon: 'assets/images/settings-icons/headset.svg',
      },
    ];
  }

  ngAfterViewInit() {
    this.checkScroll();
  }

  @HostListener('window:resize')
  onResize() {
    this.checkScroll();
  }

  setActiveTab(tabName: string) {
    this.activeTab = tabName;
    this.tabChange.emit(tabName);
  }

  checkScroll() {
    if (this.tabMenu && this.tabContainer) {
      const containerWidth = this.tabContainer.nativeElement.offsetWidth;
      const menuWidth = this.tabMenu.nativeElement.scrollWidth;
      
      this.showLeftScroll = false;
      this.showRightScroll = menuWidth > containerWidth;
    }
  }

  scrollLeft() {
    if (this.tabMenu) {
      this.tabMenu.nativeElement.scrollBy({ left: -200, behavior: 'smooth' });
    }
  }

  scrollRight() {
    if (this.tabMenu) {
      this.tabMenu.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
    }
  }
}
