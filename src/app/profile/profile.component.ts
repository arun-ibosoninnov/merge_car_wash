import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { SettingsComponent } from '../shared/settings/settings.component';
import { CollapsibleCardComponent } from '../components/collapsible-card/collapsible-card.component';
import { ProfileDetailsComponent } from '../components/profile-details/profile-details.component';
import { PasswordSettingsComponent } from '../components/password-settings/password-settings.component';
import { PlanDetailsComponent } from '../components/plan-details/plan-details.component';
import { BusinessProfileComponent } from '../components/business-profile/business-profile.component';
import { LocationManagementComponent } from '../components/location-management/location-management.component';
import { AddressFormComponent } from '../components/address-form/address-form.component';
import { ContactDetailsComponent } from '../components/contact-details/contact-details.component';
import { OperatingHoursComponent } from '../components/operating-hours/operating-hours.component';
import { LocationDetailsModalComponent } from '../components/location-details-modal/location-details-modal.component';
import { DeleteLocationModalComponent } from '../components/delete-location-modal/delete-location-modal.component';
import { EmptyLocationComponent } from '../components/empty-location/empty-location.component';
import { TeamMembersComponent } from '../components/team-members/team-members.component';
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

interface Location {
  id: string;
  branch: string;
  active?: boolean;
  [key: string]: any;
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
    PasswordSettingsComponent,
    PlanDetailsComponent,
    BusinessProfileComponent,
    LocationManagementComponent,
    AddressFormComponent,
    ContactDetailsComponent,
    OperatingHoursComponent,
    LocationDetailsModalComponent,
    DeleteLocationModalComponent,
    EmptyLocationComponent,
    TeamMembersComponent
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  @ViewChild('profileDetails') profileDetails?: ProfileDetailsComponent;
  @ViewChild('passwordSettings') passwordSettings?: PasswordSettingsComponent;
  @ViewChild('businessProfile') businessProfile?: BusinessProfileComponent;
  @ViewChild('addressForm') addressForm?: AddressFormComponent;
  @ViewChild('contactDetails') contactDetails?: ContactDetailsComponent;
  @ViewChild('operatingHours') operatingHours?: OperatingHoursComponent;
  @ViewChild('personalDetailsCard') personalDetailsCard?: CollapsibleCardComponent;
  @ViewChild('passwordCard') passwordCard?: CollapsibleCardComponent;
  @ViewChild('businessDetailsCard')
  businessDetailsCard?: CollapsibleCardComponent;
  @ViewChild('addressCard') addressCard?: CollapsibleCardComponent;
  @ViewChild('contactDetailsCard')
  contactDetailsCard?: CollapsibleCardComponent;
  @ViewChild('operatingHoursCard')
  operatingHoursCard?: CollapsibleCardComponent;

  title = 'car-wash';
  openCard: string = 'Personal Details';
  activeTab: string = 'User Profile';
  isModalOpen = false;
  isDeleteModalOpen = false;
  userProfile: UserProfile | null = null;
  locations: Location[] = [];
  selectedLocationDetails: any = null;
  selectedLocation: Location | null = null;

  constructor(
    private authService: AuthService,
    private apiService: ApiService,
    private profileService: ProfileService
  ) {}

  ngOnInit(): void {
    this.authService.validateToken().subscribe({
      next: () => {
        this.refreshProfileData();
        
        // Load locations using the stateful service
        this.profileService.loadLocations();
        
        // Subscribe to locations updates
        this.profileService.locations$.subscribe(locations => {
          this.locations = locations;
          if (this.locations.length > 0) {
            this.locations[0].active = true;
            this.onLocationSelected(this.locations[0].id);
          }
        });
      },
      error: () => {
        // AuthService handles redirection on token validation failure
      }
    });
  }

  private refreshProfileData(): void {
    this.apiService.getProfile().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.userProfile = response.data;
        }
      },
      error: (error) => {
        console.error('Failed to refresh profile data:', error);
      }
    });
  }

  onLocationSelected(locationId: string): void {
    this.profileService.getLocationDetails(locationId).subscribe(response => {
      if (response.status && response.data) {
        this.selectedLocationDetails = response.data;
      }
    });
  }

  openModal() {
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
  }

  toggleCard(cardTitle: string) {
    this.openCard = this.openCard === cardTitle ? '' : cardTitle;
  }

  onTabChange(tabName: string) {
    this.activeTab = tabName;
    switch (tabName) {
      case 'User Profile':
        this.openCard = 'Personal Details';
        // Refresh profile data when switching to User Profile tab
        this.refreshProfileData();
        break;
      case 'Account Settings':
        this.openCard = 'Plan Details';
        break;
      case 'Business Profile':
        this.openCard = 'Business Details';
        break;
      case 'Location Management':
        this.openCard = 'Address';
        break;
      case 'Help & Support':
        this.openCard = '';
        break;
      default:
        this.openCard = '';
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
      case 'Business Details':
        this.businessProfile?.onEdit();
        break;
      case 'Address':
        this.addressForm?.onEdit();
        break;
      case 'Contact Details':
        this.contactDetails?.onEdit();
        break;
      case 'Operating Hours':
        this.operatingHours?.onEdit();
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
    } else if (cardTitle === 'Business Details' && this.businessDetailsCard) {
      this.businessDetailsCard.showEditButtonAgain();
    } else if (cardTitle === 'Address' && this.addressCard) {
      this.addressCard.showEditButtonAgain();
    } else if (cardTitle === 'Contact Details' && this.contactDetailsCard) {
      this.contactDetailsCard.showEditButtonAgain();
    } else if (cardTitle === 'Operating Hours' && this.operatingHoursCard) {
      this.operatingHoursCard.showEditButtonAgain();
    }
  }

  onLocationSaved(response: any) {
    // Handle any additional logic after location is saved
    // The locations list will be automatically updated via the service
    console.log('Location saved:', response);
  }

  openDeleteModal() {
    if (this.selectedLocationDetails) {
      this.selectedLocation = this.locations.find(loc => loc.id === this.selectedLocationDetails.id) || null;
      this.isDeleteModalOpen = true;
    }
  }

  closeDeleteModal() {
    this.isDeleteModalOpen = false;
    this.selectedLocation = null;
  }

  onDeleteConfirm(location: Location) {
    if (location && location.id) {
      this.profileService.deleteLocation(location.id).subscribe({
        next: () => {
          this.closeDeleteModal();
          // If this was the selected location, clear the selection
          if (this.selectedLocationDetails && this.selectedLocationDetails.id === location.id) {
            this.selectedLocationDetails = null;
          }
        },
        error: (error) => {
          console.error('Failed to delete location:', error);
          // Error handling is done in the service
        }
      });
    }
  }
}





