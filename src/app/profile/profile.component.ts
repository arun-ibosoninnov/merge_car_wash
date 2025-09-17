import { Component, OnInit, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { SettingsComponent } from '../shared/settings/settings.component';
import { CollapsibleCardComponent } from '../components/collapsible-card/collapsible-card.component';
import { ProfileDetailsComponent } from '../components/profile-details/profile-details.component';
import { PasswordSettingsComponent } from '../components/password-settings/password-settings.component';
import { AuthService } from '../services/auth.service';
import { ApiService } from '../services/api.service';
import { ProfileService } from '../services/profile.service';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  created_at: string;
  picture_url: string;
  contact_number: string;
  role: string;
  emp_id: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    SideNavComponent,
    HeaderComponent,
    SettingsComponent,
    CollapsibleCardComponent,
    ProfileDetailsComponent,
    PasswordSettingsComponent
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  @ViewChild('profileDetails') profileDetails?: ProfileDetailsComponent;
  @ViewChild('passwordSettings') passwordSettings?: PasswordSettingsComponent;
  @ViewChild('personalDetailsCard') personalDetailsCard?: CollapsibleCardComponent;
  @ViewChild('passwordCard') passwordCard?: CollapsibleCardComponent;

  // Signals for reactive state management
  userProfile = signal<UserProfile | null>(null);
  activeTab = signal<string>('User Profile');
  openCard = signal<string>('Personal Details');
  isLoading = signal<boolean>(true);

  constructor(
    private authService: AuthService,
    private apiService: ApiService,
    private profileService: ProfileService
  ) {}

  ngOnInit(): void {
    this.authService.validateToken().subscribe({
      next: () => {
        this.refreshProfileData();
      },
      error: () => {
        // AuthService handles redirection on token validation failure
      }
    });
  }

  private refreshProfileData(): void {
    this.isLoading.set(true);
    this.apiService.getProfile().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.userProfile.set(response.data);
        }
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to refresh profile data:', error);
        this.isLoading.set(false);
      }
    });
  }

  toggleCard(cardTitle: string): void {
    this.openCard.set(this.openCard() === cardTitle ? '' : cardTitle);
  }

  onTabChange(tabName: string): void {
    this.activeTab.set(tabName);
    switch (tabName) {
      case 'User Profile':
        this.openCard.set('Personal Details');
        // Refresh profile data when switching to User Profile tab
        this.refreshProfileData();
        break;
      case 'Account Settings':
        this.openCard.set('');
        // Handle Account Settings tab for admin users
        break;
      case 'Business Profile':
        this.openCard.set('');
        // Handle Business Profile tab for admin users
        break;
      case 'Location Management':
        this.openCard.set('');
        // Handle Location Management tab for admin users
        break;
      case 'Help & Support':
        this.openCard.set('');
        break;
      default:
        this.openCard.set('');
        break;
    }
  }

  onEditProfile(cardTitle: string): void {
    switch (cardTitle) {
      case 'Personal Details':
        this.profileDetails?.onEdit();
        break;
      case 'Password':
        this.passwordSettings?.onEdit();
        break;
    }
  }

  onCancelProfileEdit(cardTitle: string): void {
    if (cardTitle === 'Personal Details' && this.personalDetailsCard) {
      this.personalDetailsCard.showEditButtonAgain();
      // Refresh profile data when personal details are updated
      this.refreshProfileData();
    } else if (cardTitle === 'Password' && this.passwordCard) {
      this.passwordCard.showEditButtonAgain();
    }
  }
}