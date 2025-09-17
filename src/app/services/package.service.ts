import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import { MessageService } from 'primeng/api';
import { LoggerService } from './logger.service';
import { Package, PackagePayload, ApiResponse, FilterParams } from '../shared/types';

@Injectable({
  providedIn: 'root'
})
export class PackageService {
  private packagesSubject = new BehaviorSubject<Package[]>([]);
  packages$: Observable<Package[]> = this.packagesSubject.asObservable();

  constructor(
    private apiService: ApiService, 
    private messageService: MessageService,
    private logger: LoggerService
  ) { }

  loadPackages(params: FilterParams = {}): void {
    let endpoint = 'package/view-all-by-user';
    const query = new URLSearchParams(params as any).toString();
    if (query) {
      endpoint += `?${query}`;
    }

    this.logger.debug('Loading packages', { endpoint, params }, 'PackageService');

    this.apiService.get<{ packages: Package[] }>(endpoint).pipe(
      catchError(err => {
        // Always clear the table when there's an error (including filter results with no data)
        this.packagesSubject.next([]);
        this.logger.error('Failed to load packages', err, 'PackageService');
        
        if (err.error?.message === "No packages found for this shop") {
          this.messageService.add({ 
            severity: 'info', 
            summary: 'Info', 
            detail: 'No packages found for this shop.' 
          });
        } else {
          this.messageService.add({ 
            severity: 'error', 
            summary: 'Error', 
            detail: err.error?.message || 'Failed to load packages.' 
          });
        }
        return throwError(() => err);
      })
    ).subscribe((res: ApiResponse<{ packages: Package[] }>) => {
      if (res.status && res.data) {
        console.log('packages', res.data.packages);
        const packages = res.data.packages.map((p: Package) => ({
          ...p,
          locations_str: p.locations?.map(l => l.name).join(', '),
          locations_tooltip: p.locations?.map(l => `• ${l.name}`).join('<br>'),
          features_tooltip: p.features?.map(f => `• ${f}`).join('<br>'),
          status_str: p.package_status ? 'Active' : 'Inactive'
        }));
        this.logger.info('Packages loaded successfully', { count: packages.length }, 'PackageService');
        this.packagesSubject.next(packages);
      }
    });
  }

  addPackage(packageData: PackagePayload): Observable<ApiResponse<Package>> {
    this.logger.debug('Adding package', packageData, 'PackageService');
    return this.apiService.post<Package>('package/add', packageData).pipe(
      catchError(err => {
        this.logger.error('Failed to add package', err, 'PackageService');
        // this.messageService.add({ 
        //   severity: 'error', 
        //   summary: 'Error', 
        //   detail: err.error?.message || 'Failed to add package.' 
        // });
        return throwError(() => err);
      })
    );
  }

  updatePackage(packageId: string, payload: Partial<PackagePayload>): Observable<ApiResponse<Package>> {
    this.logger.debug('Updating package', { packageId, payload }, 'PackageService');
    return this.apiService.put<Package>(`package/edit/${packageId}`, payload).pipe(
      catchError(err => {
        this.logger.error('Failed to update package', err, 'PackageService');
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: err.error?.message || 'Failed to update package.' 
        });
        return throwError(() => err);
      })
    );
  }

  deletePackage(packageId: string): Observable<ApiResponse<any>> {
    this.logger.debug('Deleting package', { packageId }, 'PackageService');
    return this.apiService.delete(`package/delete/${packageId}`).pipe(
      catchError(err => {
        this.logger.error('Failed to delete package', err, 'PackageService');
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: err.error?.message || 'Failed to delete package.' 
        });
        return throwError(() => err);
      })
    );
  }

  removePackageFromList(packageId: string): void {
    const currentPackages = this.packagesSubject.getValue();
    const updatedPackages = currentPackages.filter(pkg => pkg.id !== packageId);
    this.packagesSubject.next(updatedPackages);
  }

  // New method to fetch car wash packages for orders
  getCarWashPackages(): Observable<ApiResponse<Package[]>> {
    this.logger.debug('Fetching car wash packages for orders', {}, 'PackageService');
    return this.apiService.get<Package[]>('package/view-car-wash-packages').pipe(
      catchError(err => {
        this.logger.error('Failed to fetch car wash packages', err, 'PackageService');
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: err.error?.message || 'Failed to fetch car wash packages.' 
        });
        return throwError(() => err);
      })
    );
  }
}
