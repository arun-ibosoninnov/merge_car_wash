import { Component, OnInit, OnDestroy, HostListener, ElementRef } from '@angular/core';
import { NavigationService } from '../../services/navigation.service';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ProfileService } from '../../services/profile.service';
import { CommonModule } from '@angular/common';
import { ProfileDropdownComponent } from '../../components/profile-dropdown/profile-dropdown.component';
import { UserProfile } from '../types/user.interface';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, ProfileDropdownComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit, OnDestroy {
  isMobileNavOpen = false;
  isSidebarCollapsed = false;
  isProfileDropdownOpen = false;
  userProfile: UserProfile | null = null;
  private subscriptions: Subscription = new Subscription();

  constructor(
    private navigationService: NavigationService,
    private apiService: ApiService,
    private authService: AuthService,
    private profileService: ProfileService,
    private elementRef: ElementRef
  ) {
    this.subscriptions.add(
      this.navigationService.isMobileNavOpen$.subscribe(isOpen => {
        this.isMobileNavOpen = isOpen;
      })
    );
    
    this.navigationService.isSidebarCollapsed$.subscribe(collapsed => {
      this.isSidebarCollapsed = collapsed;
    });
  }

  ngOnInit(): void {
    this.subscribeToProfileChanges();
    this.loadUserProfile();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  subscribeToProfileChanges(): void {
    this.subscriptions.add(
      this.profileService.userProfile$.subscribe(profile => {
        this.userProfile = profile;
      })
    );
  }

  loadUserProfile(): void {
    this.authService.validateToken().subscribe({
      next: () => {
        this.apiService.getProfile().subscribe({
          next: (response) => {
            if (response.status && response.data) {
              this.profileService.setUserProfile(response.data);
            }
          },
          error: (error) => {
            console.error('Error loading profile in header:', error);
          }
        });
      },
      error: () => {
        // AuthService handles redirection on token validation failure
      }
    });
  }

  toggleMobileNav() {
    this.navigationService.toggleMobileNav();
  }

  toggleProfileDropdown() {
    this.isProfileDropdownOpen = !this.isProfileDropdownOpen;
  }

  getProfileImage(): string {
    if (this.userProfile?.picture_url) {
      return this.userProfile.picture_url;
    }
    return 'assets/images/avatar.png';
  }

  get initials(): string {
    const name = this.userProfile?.name;
    if (!name) return '';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }

  get hasProfileImage(): boolean {
    return !!(this.userProfile?.picture_url);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.isProfileDropdownOpen) {
      const target = event.target as HTMLElement;
      const clickedInside = this.elementRef.nativeElement.contains(target);
      
      if (!clickedInside) {
        this.isProfileDropdownOpen = false;
      }
    }
  }
}
