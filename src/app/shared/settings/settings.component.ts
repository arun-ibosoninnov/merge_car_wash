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
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss'],
})
export class SettingsComponent implements AfterViewInit {
  @Input() userProfile: { role: string } | null = null;
  @Output() tabChange = new EventEmitter<string>();
  activeTab = 'User Profile';

  @ViewChild('tabContainer') tabContainer!: ElementRef;
  @ViewChild('tabMenu') tabMenu!: ElementRef;

  showLeftScroll = false;
  showRightScroll = false;

  get tabs() {
    const allTabs = [
      {
        name: 'User Profile',
        icon: 'assets/images/settings-icons/user-cog.svg',
      },
      {
        name: 'Account Settings',
        icon: 'assets/images/settings-icons/adjustments.svg',
      },
      {
        name: 'Business Profile',
        icon: 'assets/images/settings-icons/briefcase.svg',
      },
      {
        name: 'Location Management',
        icon: 'assets/images/settings-icons/map-pin-cog.svg',
      },
      {
        name: 'Help & Support',
        icon: 'assets/images/settings-icons/headset.svg',
      },
    ];

    if (this.userProfile?.role === 'admin') {
      return allTabs;
    }
    // For staff users, only show User Profile and Help & Support
    return allTabs.filter((tab) => 
      tab.name === 'User Profile' || tab.name === 'Help & Support'
    );
  }

  ngAfterViewInit() {
    this.checkScroll();
  }

  @HostListener('window:resize')
  onResize() {
    this.checkScroll();
  }

  checkScroll() {
    setTimeout(() => {
      const container = this.tabContainer.nativeElement;
      const menu = this.tabMenu.nativeElement;
      this.showLeftScroll = menu.scrollLeft > 0;
      this.showRightScroll =
        menu.scrollWidth > menu.clientWidth + menu.scrollLeft;
    }, 0);
  }

  setActiveTab(tabName: string) {
    this.activeTab = tabName;
    this.tabChange.emit(tabName);
    this.checkScroll();
  }

  scrollLeft() {
    this.tabMenu.nativeElement.scrollBy({ left: -200, behavior: 'smooth' });
    this.checkScroll();
  }

  scrollRight() {
    this.tabMenu.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
    this.checkScroll();
  }
}
