import { Injectable } from '@angular/core';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import { MessageService } from 'primeng/api';
import { UserProfile } from '../shared/types/user.interface';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private locationsSubject = new BehaviorSubject<any[]>([]);
  public locations$ = this.locationsSubject.asObservable();
  
  // User profile state management
  private userProfileSubject = new BehaviorSubject<UserProfile | null>(null);
  public userProfile$ = this.userProfileSubject.asObservable();

  constructor(private apiService: ApiService, private messageService: MessageService) { }

  changePassword(data: {current_password: string, new_password: string}): Observable<any> {
    return this.apiService.post('user/change-password', data);
  }

  getBusinessProfile(): Observable<any> {
    return this.apiService.get('shop/view-shop');
  }

  getLocations(): Observable<any> {
    return this.apiService.get('location/view-location-user');
  }

  loadLocations(): void {
    this.getLocations().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.locationsSubject.next(response.data);
        } else {
          this.locationsSubject.next([]);
        }
      },
      error: (error) => {
        console.error('Failed to load locations:', error);
        this.locationsSubject.next([]);
      }
    });
  }

  getLocationDetails(locationId: string): Observable<any> {
    return this.apiService.get(`location/view-location/${locationId}`);
  }

  updateBusinessProfile(shopId: string, data: FormData): Observable<any> {
    return this.apiService.put(`shop/edit-shop/${shopId}`, data).pipe(
      tap(() => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Bussines Profile updated successfully' });
      }),
      catchError(error => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update business profile. Please try again.' });
        return throwError(() => error);
      })
    );
  }
  
  updateLocationDetails(locationId: string, data: any): Observable<any> {
    return this.apiService.put(`location/edit-location/${locationId}`, data);
  }

  deleteLocation(locationId: string): Observable<any> {
    return this.apiService.delete(`location/${locationId}`).pipe(
      tap(() => {
        // Reload locations after successful deletion
        this.loadLocations();
        this.messageService.add({ severity: 'success', summary: 'Location Deleted!', detail: 'The location has been removed successfully' });
      }),
      catchError(error => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to delete location. Please try again.' });
        return throwError(() => error);
      })
    );
  }

  // User profile management methods
  getUserProfile(): Observable<any> {
    return this.apiService.getProfile();
  }

  updateUserProfile(profileData: FormData): Observable<any> {
    return this.apiService.updateProfile(profileData).pipe(
      tap((response) => {
        if (response.status) {
          // After successful update, refresh complete profile data to ensure we have all fields
          this.refreshUserProfile();
        }
      })
    );
  }

  setUserProfile(profile: UserProfile): void {
    this.userProfileSubject.next(profile);
  }

  refreshUserProfile(): void {
    this.getUserProfile().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.userProfileSubject.next(response.data);
        }
      },
      error: (error) => {
        console.error('Failed to refresh user profile:', error);
      }
    });
  }
} 