import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { tap, catchError, throwError, shareReplay } from 'rxjs';
import { ApiService } from './api.service';
import { LocationApiResponse, LocationOption } from '../shared/types';

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private locationsSubject = new BehaviorSubject<LocationApiResponse[]>([]);
  public locations$ = this.locationsSubject.asObservable();
  private locationsCache$?: Observable<any>;
  private lastFetchTime = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor(private apiService: ApiService) {}

  /**
   * Fetch all locations for the current user with caching
   */
  getLocations(): Observable<any> {
    const now = Date.now();
    
    // Return cached data if still valid
    if (this.locationsCache$ && (now - this.lastFetchTime) < this.CACHE_DURATION) {
      return this.locationsCache$;
    }

    // Create new observable with caching
    this.locationsCache$ = this.apiService.get('location/view-location-user').pipe(
      tap((response) => {
        if (response.status && response.data) {
          this.locationsSubject.next(response.data);
          this.lastFetchTime = now;
        }
      }),
      catchError(error => {
        console.error('Error fetching locations:', error);
        // Return empty array on error to prevent breaking the UI
        this.locationsSubject.next([]);
        return of({ status: false, data: [] });
      }),
      shareReplay(1) // Cache the result for multiple subscribers
    );

    return this.locationsCache$;
  }

  /**
   * Load locations and update the subject
   */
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

  /**
   * Get location options for dropdown
   */
  getLocationOptions(): LocationOption[] {
    const locations = this.locationsSubject.value;
    return locations
      .filter(location => location.status) // Only show active locations
      .map(location => ({
        label: `${location.branch} - ${location.city}`,
        value: location.id
      }));
  }

  /**
   * Get location by ID
   */
  getLocationById(locationId: string): LocationApiResponse | undefined {
    return this.locationsSubject.value.find(location => location.id === locationId);
  }

  /**
   * Get current locations value
   */
  getCurrentLocations(): LocationApiResponse[] {
    return this.locationsSubject.value;
  }

  /**
   * Clear cache and force refresh
   */
  refreshLocations(): void {
    this.locationsCache$ = undefined;
    this.lastFetchTime = 0;
    this.loadLocations();
  }

  /**
   * Check if locations are loaded
   */
  hasLocations(): boolean {
    return this.locationsSubject.value.length > 0;
  }
}
