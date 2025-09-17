import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map, catchError, throwError } from 'rxjs';
import { FleetClient, FleetStats, FleetFilter, FleetApiResponse, FleetApiData, FleetListRequest } from '../models/fleet.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FleetService {
  private baseUrl = environment.baseUrl;
  
  // Signals for reactive state management
  private readonly fleetClients = signal<FleetClient[]>([]);
  private readonly loading = signal<boolean>(false);
  private readonly error = signal<string | null>(null);
  private readonly pagination = signal<{ page: number; limit: number; total: number }>({
    page: 1,
    limit: 10,
    total: 0
  });

  constructor(private http: HttpClient) {}

  // Getters for reactive state
  getFleetClients() {
    return this.fleetClients();
  }

  getLoading() {
    return this.loading();
  }

  getError() {
    return this.error();
  }

  getPagination() {
    return this.pagination();
  }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('userData');
      if (userData) {
        try {
          const parsedData = JSON.parse(userData);
          const token = parsedData?.token;
          if (token) {
            headers = headers.set('Authorization', `Bearer ${token}`);
          }
        } catch (error) {
          console.error('Failed to parse user data from localStorage', error);
        }
      }
    }
    
    return headers;
  }

  /**
   * Load fleet data from API
   */
  loadFleets(request: FleetListRequest = {}): Observable<{ fleets: FleetClient[]; pagination: any }> {
    this.loading.set(true);
    this.error.set(null);

    const params = new URLSearchParams();
    
    if (request.page) params.set('page', request.page.toString());
    if (request.limit) params.set('limit', request.limit.toString());
    if (request.frequency) {
      const frequencies = request.frequency.split(',').map(f => f.trim().toLowerCase()).join(',');
      params.set('frequency', frequencies);
    }
    if (request.duration) {
      const durations = request.duration.split(',').map(d => d.trim().toLowerCase()).join(',');
      params.set('duration', durations);
    }
    if (request.vehicle_type) {
      const vehicleTypes = request.vehicle_type.split(',').map(v => v.trim().toLowerCase()).join(',');
      params.set('vehicle_type', vehicleTypes);
    }
    if (request.search) params.set('search', request.search);

    const url = `${this.baseUrl}/fleet?${params.toString()}`;

    return this.http.get<FleetApiResponse>(url, { headers: this.getHeaders() }).pipe(
      map((response: FleetApiResponse) => {
        if (response.status && response.data) {
          const fleets = this.mapApiDataToFleetClients(response.data.fleets);
          const pagination = response.data.pagination;
          
          this.fleetClients.set(fleets);
          this.pagination.set(pagination);
          
          return { fleets, pagination };
        } else {
          throw new Error(response.message || 'Failed to load fleets');
        }
      }),
      catchError((error) => {
        this.error.set(error.message || 'An error occurred while loading fleets');
        this.loading.set(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * Map API data to frontend FleetClient interface
   */
  private mapApiDataToFleetClients(apiData: FleetApiData[]): FleetClient[] {
    return apiData.map(item => ({
      id: item.id,
      clientName: item.name,
      vehicleType: item.vehicle_type,
      pricePerVehicle: item.price,
      package: item.package_name,
      duration: `${item.duration.months} months`,
      frequency: item.frequency,
      committedWashesPerMonth: item.committed_washes,
      avgWashesPerMonth: item.avg_washes,
      vehicles: item.is_license_plate_added ? 'View license plates' : 'Add license plates',
      licensePlates: [],
      isLicensePlateAdded: item.is_license_plate_added
    }));
  }

  /**
   * Create a new fleet
   */
  createFleet(fleetData: any): Observable<any> {
    this.loading.set(true);
    this.error.set(null);

    const url = `${this.baseUrl}/fleet`;
    
    return this.http.post<any>(url, fleetData, { headers: this.getHeaders() }).pipe(
      map((response: any) => {
        this.loading.set(false);
        if (response.status) {
          // Reload fleet data to include the newly created fleet
          this.loadFleets().subscribe();
        }
        return response;
      }),
      catchError((error) => {
        this.error.set(error.message || 'An error occurred while creating fleet');
        this.loading.set(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * Filter fleet clients based on criteria
   */
  filterFleetClients(filter: FleetFilter): FleetClient[] {
    let filteredClients = [...this.fleetClients()];

    if (filter.searchTerm) {
      const searchTerm = filter.searchTerm.toLowerCase();
      filteredClients = filteredClients.filter(client =>
        client.clientName.toLowerCase().includes(searchTerm) ||
        client.vehicleType.toLowerCase().includes(searchTerm) ||
        client.package.toLowerCase().includes(searchTerm)
      );
    }

    if (filter.vehicleTypes && filter.vehicleTypes.length > 0) {
      filteredClients = filteredClients.filter(client =>
        filter.vehicleTypes!.includes(client.vehicleType)
      );
    }

    if (filter.durations && filter.durations.length > 0) {
      filteredClients = filteredClients.filter(client =>
        filter.durations!.includes(client.duration)
      );
    }

    if (filter.frequencies && filter.frequencies.length > 0) {
      filteredClients = filteredClients.filter(client =>
        filter.frequencies!.includes(client.frequency)
      );
    }

    return filteredClients;
  }

  /**
   * Get fleet statistics using API data
   */
  getFleetStats(): FleetStats {
    const fleets = this.fleetClients();
    const pagination = this.pagination();
    
    // Use total count from API instead of current page count
    const totalFleets = pagination.total;
    
    // Note: totalVehicles and monthlyRevenue are calculated from current page data only
    // For accurate totals, these would need to be provided by the API or calculated differently
    const totalVehicles = fleets.reduce((sum, fleet) => {
      const vehicleCount = parseInt(fleet.vehicles.replace(/\D/g, '')) || 0;
      return sum + vehicleCount;
    }, 0);
    const activeContracts = totalFleets; // Using total fleets as active contracts
    const monthlyRevenue = fleets.reduce((sum, fleet) => sum + (fleet.pricePerVehicle * 10), 0); // Mock calculation

    return {
      totalFleets,
      totalVehicles,
      activeContracts,
      monthlyRevenue
    };
  }

  getFleetStatsWithIcons() {
    const stats = this.getFleetStats();
    return [
      {
        title: 'Total Fleets',
        value: stats.totalFleets,
        icon: '/assets/images/doc.png',
        color: 'green'
      },
      {
        title: 'Total Vehicles',
        value: stats.totalVehicles,
        icon: '/assets/images/doc.png',
        color: 'blue'
      },
      {
        title: 'Active Contracts',
        value: stats.activeContracts,
        icon: '/assets/images/doc.png',
        color: 'purple'
      },
      {
        title: 'Monthly Revenue',
        value: `$${stats.monthlyRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}`,
        icon: '/assets/images/doc.png',
        color: 'orange'
      }
    ];
  }

  /**
   * Add new fleet client
   */
  addFleetClient(client: Omit<FleetClient, 'id'>): void {
    const newClient: FleetClient = {
      ...client,
      id: Date.now().toString()
    };
    this.fleetClients.update(clients => [newClient, ...clients]);
  }

  /**
   * Update fleet client
   */
  updateFleetClient(id: string, updates: Partial<FleetClient>): void {
    this.fleetClients.update(clients =>
      clients.map(client =>
        client.id === id ? { ...client, ...updates } : client
      )
    );
  }

  /**
   * Delete fleet client
   */
  deleteFleetClient(id: string): void {
    this.fleetClients.update(clients =>
      clients.filter(client => client.id !== id)
    );
  }

  /**
   * Get license plates for a specific fleet
   */
  getLicensePlates(fleetId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/fleet/${fleetId}/license-plates`, { headers: this.getHeaders() }).pipe(
      map((response: any) => response),
      catchError((error) => {
        console.error('Error fetching license plates:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Import license plates for a specific fleet
   */
  importLicensePlates(fleetId: string, licensePlates: string[]): Observable<any> {
    const payload = {
      license_plates: licensePlates
    };

    return this.http.post(`${this.baseUrl}/fleet/${fleetId}/license-plates`, payload, { headers: this.getHeaders() }).pipe(
      map((response: any) => response),
      catchError((error) => {
        console.error('Error importing license plates:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Update license plate for a specific fleet
   */
  updateLicensePlate(plateId: string, licensePlate: string): Observable<any> {
    const payload = {
      license_plate: licensePlate
    };

    return this.http.put(`${this.baseUrl}/fleet/license-plate/${plateId}`, payload, { headers: this.getHeaders() }).pipe(
      map((response: any) => response),
      catchError((error) => {
        console.error('Error updating license plate:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Delete a single license plate
   */
  deleteLicensePlate(plateId: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/fleet/license-plate/${plateId}`, { 
      headers: this.getHeaders()
    }).pipe(
      map((response: any) => response),
      catchError((error) => {
        console.error('Error deleting license plate:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Delete multiple license plates
   */
  deleteLicensePlates(plateIds: string[]): Observable<any> {
    const payload = {
      plate_ids: plateIds
    };

    return this.http.delete(`${this.baseUrl}/fleet/license-plates`, { 
      headers: this.getHeaders(),
      body: JSON.stringify(payload)
    }).pipe(
      map((response: any) => response),
      catchError((error) => {
        console.error('Error deleting license plates:', error);
        return throwError(() => error);
      })
    );
  }
}
