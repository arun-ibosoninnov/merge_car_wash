// API Response Interfaces
export interface FleetApiResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    fleets: FleetApiData[];
    pagination: FleetPagination;
  };
}

export interface FleetApiData {
  id: string;
  name: string;
  price: number;
  vehicle_count: number;
  committed_washes: number;
  avg_washes: number;
  vehicle_type: string;
  duration: {
    months: number;
  };
  frequency: string;
  created_at: string;
  updated_at: string;
  package_name: string;
  is_license_plate_added: boolean;
}

export interface FleetPagination {
  page: number;
  limit: number;
  total: number;
}

// Frontend Display Interfaces
export interface FleetClient {
  id: string;
  clientName: string;
  vehicleType: string;
  pricePerVehicle: number;
  package: string;
  duration: string;
  frequency: string;
  committedWashesPerMonth: number;
  avgWashesPerMonth: number;
  vehicles: string;
  licensePlates?: string[];
  isLicensePlateAdded: boolean;
}

export interface FleetStats {
  totalFleets: number;
  totalVehicles: number;
  activeContracts: number;
  monthlyRevenue: number;
}

export interface FleetFilter {
  searchTerm?: string;
  vehicleTypes?: string[];
  durations?: string[];
  frequencies?: string[];
}

// API Request Interfaces
export interface FleetListRequest {
  page?: number;
  limit?: number;
  frequency?: string;
  duration?: string;
  vehicle_type?: string;
  search?: string;
}
