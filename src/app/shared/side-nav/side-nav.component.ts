import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../../components/logo/logo.component';
import { NavigationService } from '../../services/navigation.service';
import { ProfileService } from '../../services/profile.service';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UserProfile } from '../types/user.interface';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-side-nav',
  standalone: true,
  imports: [CommonModule, LogoComponent, RouterLink, RouterLinkActive ],
  templateUrl: './side-nav.component.html',
  styleUrls: ['./side-nav.component.scss']
})
export class SideNavComponent implements OnInit, OnDestroy {
  isCollapsed = false;
  isMobileNavOpen = false;
  userProfile: UserProfile | null = null;
  private subscriptions: Subscription = new Subscription();

  constructor(
    private navigationService: NavigationService,
    private profileService: ProfileService,
    private authService: AuthService,
    private apiService: ApiService
  ) {
    this.subscriptions.add(
      this.navigationService.isMobileNavOpen$.subscribe(isOpen => {
        this.isMobileNavOpen = isOpen;
      })
    );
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
            console.error('Error loading profile in side-nav:', error);
          }
        });
      },
      error: () => {
        // AuthService handles redirection on token validation failure
      }
    });
  }

  toggleCollapse() {
    this.isCollapsed = !this.isCollapsed;
    this.navigationService.setSidebarCollapsed(this.isCollapsed);
  }

  onEditProfile() {
    // TODO: Implement edit profile functionality
    console.log('Edit profile clicked');
  }

  onLogout() {
    this.authService.logout();
  }

  getProfileImage(): string {
    if (this.userProfile?.picture_url) {
      return this.userProfile.picture_url;
    }
    return 'assets/images/avatar.png';
  }

  get userName(): string {
    return this.userProfile?.name || '';
  }

  get userRole(): string {
    return this.userProfile?.role || 'User';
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
}
