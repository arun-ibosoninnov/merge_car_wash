// API Response Types
export interface ApiResponse<T = any> {
  status: boolean;
  message?: string;
  data?: T;
  error?: {
    message: string;
    code?: string;
  };
}

export interface PaginatedResponse<T> {
  status: boolean;
  message?: string;
  data: {
    items: T[];
    total: number;
    page: number;
    limit: number;
  };
  error?: {
    message: string;
    code?: string;
  };
}

// User Types
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  created_at: string;
  picture_url: string;
  contact_number: string;
  role: string;
  emp_id: string;
}

export interface UserData {
  token: string;
  email: string;
  name: string;
  profileImage: string;
  is_remember: boolean;
  date: Date;
  role?: string;
}

export interface SavedUser extends UserData {
  // Additional properties for saved users
}

// Location Types
export interface Location {
  id: string;
  name: string;
  branch: string;
  active?: boolean;
}

export interface LocationApiResponse {
  id: string;
  user_id: string;
  shop_id: string;
  branch: string;
  city: string;
  street_address: string;
  state: string;
  country: string;
  zip_code: string;
  email: string;
  contact: string;
  status: boolean;
  created_at: string;
  updated_at: string;
}

export interface LocationOption {
  label: string;
  value: string;
}

export interface LocationDetails {
  id: string;
  shop_name: string;
  email: string;
  contact: string;
  street: string;
  city: string;
  state: string;
  zipcode: string;
  country: string;
  hours: Day[];
}

export interface Day {
  day: string;
  is_closed: boolean;
  time: {
    openTime: string | null;
    closeTime: string | null;
  };
}

export interface Time {
  label: string;
  value: string;
}

export interface OperatingHours {
  day: string;
  time: {
    openTime: string;
    closeTime: string;
  };
  is_closed: boolean;
}

// Package Types
export interface Package {
  id: string;
  package_name: string;
  wash_types: string[];
  features: string[];
  package_status: boolean;
  family_plan: boolean;
  family_vehicles_count: number;
  family_discount: string;
  license_plate_needed: boolean;
  theme_color: string;
  single_list_price: string;
  single_strikeoff_price: string;
  monthly_list_price: string;
  monthly_strikeoff_price: string;
  wash_count_period: string;
  wash_count_frequency: number;
  status: boolean;
  created_at: string;
  updated_at: string;
  locations: Location[];
  locations_str?: string;
  locations_tooltip?: string;
  features_tooltip?: string;
  status_str?: string;
}

export interface PackagePayload {
  package_name: string;
  wash_types: string[];
  features: string[];
  package_status: boolean;
  family_plan: boolean;
  family_vehicles_count?: number;
  family_discount?: string;
  license_plate_needed: boolean;
  theme_color: string;
  single_list_price: string;
  single_strikeoff_price?: string;
  monthly_list_price: string;
  monthly_strikeoff_price?: string;
  wash_count_period: string;
  wash_count_frequency: number;
  locations: string[];
  features_list: string[];
}

// Customer Types
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicle: Vehicle;
  totalVisits: number;
  totalSpent: string;
  averageRating: number;
  lastVisit?: string;
}

export interface CustomerData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  licensePlate: string;
  customerType: string;
}

export interface CustomerApiPayload {
  name: string;
  email: string;
  phone: string;
  license_plate: string;
  customer_type: string;
}

// Vehicle Types
export interface Vehicle {
  id?: string;
  make: string;
  model: string;
  year: number;
  color: string;
  licensePlate: string;
  isActive?: boolean;
}

export interface State {
  label: string;
  value: string;
}

// Filter Types
export interface FilterOptions {
  carWashTypes: string[];
  statuses: string[];
  locations: string[];
  sortBy: string;
}

export interface SortOption {
  field: string;
  order: 'asc' | 'desc';
}

export interface FilterParams {
  package_status?: string;
  wash_types?: string;
  locations?: string;
  sort_by?: string;
}

// Tab and UI Types
export interface TabItem {
  label: string;
  content: string;
  isActive: boolean;
}

export interface CustomerStatData {
  title: string;
  value: string;
  percentage: string;
  periodText: string;
  gradient: string;
  icon?: string;
  tooltip?: string;
}

export interface DashboardStatData {
  title: string;
  value: string;
  percentage: string;
  periodText: string;
  gradient: string;
  icon?: string;
  showProgressBar?: boolean;
  progressPercentage?: number;
  tooltip?: string;
  textColor?: string;
}

export interface ServiceOptinStatData {
  title: string;
  value: string;
  subText: string;
  backgroundColor: string;
  textColor: string;
  valueColor: string;
  icon?: string;
  tooltip?: string;
}

export interface NewVsReturningData {
  title: string;
  newCustomers: {
    count: string;
    percentage: string;
  };
  returningCustomers: {
    count: string;
    percentage: string;
  };
  gradient: string;
  tooltip?: string;
}

export interface CustomerStatisticsApiResponse {
  total_customers_this_month: string | null;
  total_customers_last_month: string | null;
  customer_growth_percentage: string | null;
  new_customers_this_month: string | null;
  new_customers_last_month: string | null;
  new_customers_growth_percentage: string | null;
  revenue_this_month: string | null;
  revenue_last_month: string | null;
  revenue_growth_percentage: string | null;
  visits_this_month: string | null;
  visits_last_month: string | null;
  visit_growth_percentage: string | null;
}

export interface DashboardCustomerStatisticsApiResponse {
  active_customers: number;
  active_customers_prev: number;
  growth: string;
  customer_satisfaction: number;
  membership_renewal: string;
  new_customers: number;
  new_customers_pct: string;
  returning_customers: number;
  returning_customers_pct: string;
}

export interface CustomerTrendApiResponse {
  title: string;
  labels: string[];
  newCustomers: number[];
  returningCustomers: number[];
}

export interface RevenueStatisticsApiResponse {
  revenue: {
    value: number;
    growth: number;
  };
  active_members: {
    value: number;
    growth: number;
  };
  avg_revenue_per_wash: {
    value: number;
    growth: number;
  };
  subscription_count: {
    value: number;
    growth: number;
  };
}

export interface TopSellingServiceResponse {
  name: string;
  total_orders: number;
  total_revenue: number;
}

export interface RevenueByServiceTypeResponse {
  title: string;
  labels: string[];
  data: number[];
}

export interface RevenueTrendResponse {
  title: string;
  labels: number[];
  data: number[];
}

// Service History Types
export interface ServiceRecord {
  id: string;
  date: string;
  packageName: string;
  amount: number;
  status: 'completed' | 'pending' | 'cancelled';
  location: string;
  vehicle: string;
}

export interface ServiceHistoryRecord {
  id: string;
  package_name: string;
  make: string;
  model: string;
  year: number;
  default_vehicle: boolean;
  branch: string;
  final_price: string;
  created_at: string;
  wash_type: string;
  appointment_time: string;
 
}

// Review Types
export interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  date: string;
  packageName: string;
}

// Appointment Types
export interface Appointment {
  id: string;
  customerName: string;
  date: string;
  time: string;
  packageName: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  vehicleInfo: string;
}

// Country Types
export interface Country {
  name: string;
  code: string;
  flag: string;
}

// Authentication Types
export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResponse extends ApiResponse<{
  token: string;
  user: UserProfile;
}> {}

export interface ResetPasswordRequest {
  password: string;
  token: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

// Vehicle API Response Types
export interface VehicleData {
  status: string;
  vin: string;
  year: number;
  make: string;
  model: string;
  state: string;
  plate: string;
  _utc: string;
  last_updated: string;
  cached: string;
} 

// Family Plan Vehicle Types
export interface FamilyPlanVehicle {
  id: string;
  vin: string;
  license_plate: string;
  state: string;
  make: string;
  model: string;
  year: number;
  status: boolean;
  default_vehicle: boolean;
  customer_id: string;
  created_at: string;
  updated_at: string;
  is_family_plan: boolean;
}