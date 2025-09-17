import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../shared/types/user.interface';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-profile-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile-dropdown.component.html',
  styleUrls: ['./profile-dropdown.component.scss'],
})
export class ProfileDropdownComponent implements OnInit {
  userProfile: UserProfile | null = null;
  isLoading = true;

  constructor(
    private authService: AuthService,
    private apiService: ApiService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
  }

  loadUserProfile(): void {
    this.authService.validateToken().subscribe({
      next: () => {
        this.apiService.getProfile().subscribe({
          next: (response) => {
            if (response.status && response.data) {
              this.userProfile = response.data;
            }
            this.isLoading = false;
          },
          error: (error) => {
            console.error('Error loading profile:', error);
            this.isLoading = false;
          }
        });
      },
      error: () => {
        this.isLoading = false;
        // AuthService handles redirection on token validation failure
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.messageService.add({ severity: 'success', summary: 'You are logged out!', detail: 'You have successfully logged out of your account.', life: 3000 });
  }

  getProfileImage(): string {
    if (this.userProfile?.picture_url) {
      return this.userProfile.picture_url;
    }
    return 'assets/images/avatar.png';
  }

  getDisplayName(): string {
    return this.userProfile?.name || 'User';
  }

  getDisplayRole(): string {
    return this.userProfile?.role || 'Role';
  }

  getDisplayPhone(): string {
    return this.userProfile?.contact_number || 'N/A';
  }

  getDisplayEmail(): string {
    return this.userProfile?.email || 'N/A';
  }
}
