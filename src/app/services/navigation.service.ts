import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private isMobileNavOpen = new BehaviorSubject<boolean>(false);
  isMobileNavOpen$ = this.isMobileNavOpen.asObservable();

  private isSidebarCollapsed = new BehaviorSubject<boolean>(false);
  isSidebarCollapsed$ = this.isSidebarCollapsed.asObservable();

  toggleMobileNav() {
    this.isMobileNavOpen.next(!this.isMobileNavOpen.value);
  }

  toggleSidebarCollapse() {
    this.isSidebarCollapsed.next(!this.isSidebarCollapsed.value);
  }

  setSidebarCollapsed(collapsed: boolean) {
    this.isSidebarCollapsed.next(collapsed);
  }
}
