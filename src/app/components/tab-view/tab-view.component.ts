import {
  Component,
  EventEmitter,
  Output,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnInit,
  HostListener,
  Input,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TabItem {
  name: string;
  icon?: string;
}

@Component({
  selector: 'app-tab-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tab-view.component.html',
  styleUrls: ['./tab-view.component.scss'],
})
export class TabViewComponent implements OnInit, AfterViewInit {
  @Input() tabs: TabItem[] = [];
  @Input() defaultActiveTab?: string;
  @Input() hideStats: boolean = false;
  @Output() tabChange = new EventEmitter<string>();
  @Output() hideStatsChange = new EventEmitter<boolean>();

  @ViewChild('tabContainer') tabContainer!: ElementRef;
  @ViewChild('tabMenu') tabMenu!: ElementRef;

  showLeftScroll = false;
  showRightScroll = false;
  activeTab = '';

  ngOnInit() {
    // Set default active tab
    if (this.defaultActiveTab) {
      this.activeTab = this.defaultActiveTab;
    } else if (this.tabs.length > 0) {
      this.activeTab = this.tabs[0].name;
    }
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
    setTimeout(() => this.checkScroll(), 300);
  }

  scrollRight() {
    this.tabMenu.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
    setTimeout(() => this.checkScroll(), 300);
  }

  toggleHideStats() {
    this.hideStats = !this.hideStats;
    this.hideStatsChange.emit(this.hideStats);
  }
}
