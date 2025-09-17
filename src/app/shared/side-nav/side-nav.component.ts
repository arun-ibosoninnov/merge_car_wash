import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../../components/logo/logo.component';
import { NavigationService } from '../../services/navigation.service';
import { ProfileService } from '../../services/profile.service';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { RoleService } from '../../services/role.service';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UserProfile } from '../types/user.interface';
import { UserRole } from '../types/role.interface';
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
  currentUserRole: UserRole | null = null;
  private subscriptions: Subscription = new Subscription();

  constructor(
    private navigationService: NavigationService,
    private profileService: ProfileService,
    private authService: AuthService,
    private apiService: ApiService,
    private roleService: RoleService
  ) {
    this.subscriptions.add(
      this.navigationService.isMobileNavOpen$.subscribe(isOpen => {
        this.isMobileNavOpen = isOpen;
      })
    );
  }

  ngOnInit(): void {
    this.subscribeToProfileChanges();
    this.subscribeToRoleChanges();
    this.loadUserProfile();
    
    // Ensure role is set from auth service if available
    this.initializeRoleFromAuth();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  subscribeToProfileChanges(): void {
    this.subscriptions.add(
      this.profileService.userProfile$.subscribe(profile => {
        this.userProfile = profile;
        // Set role when profile is loaded
        if (profile?.role) {
          this.roleService.setUserRole(profile.role as any);
        }
      })
    );
  }

  subscribeToRoleChanges(): void {
    this.subscriptions.add(
      this.roleService.currentUserRole$.subscribe((role: UserRole | null) => {
        this.currentUserRole = role;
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
              // Set role when profile is loaded
              if (response.data?.role) {
                this.roleService.setUserRole(response.data.role as any);
              }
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

  // Role-based permission methods
  get isAdmin(): boolean {
    return this.roleService.isAdmin();
  }

  get isStaff(): boolean {
    return this.roleService.isStaff();
  }

  hasPermission(permission: string): boolean {
    return this.roleService.hasPermission(permission as any);
  }

  get dashboardRoute(): string {
    return this.isStaff ? '/attendance' : '/dashboard';
  }

  private initializeRoleFromAuth(): void {
    // Check if role is already set
    if (this.roleService.getCurrentUserRole()) {
      return;
    }

    // Try to get role from auth service user data
    const userData = this.authService.user();
    if (userData?.role) {
      this.roleService.setUserRole(userData.role as any);
    } else {
      // Default to admin if no role is found
      this.roleService.setUserRole(UserRole.ADMIN);
    }
  }
}
