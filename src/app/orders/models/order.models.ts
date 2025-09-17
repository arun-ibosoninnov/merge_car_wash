export interface OrderStatus {
  label: string;
  value: string;
  color: string;
}

export interface ApiOrderResponse {
  status: boolean;
  status_code: number;
  data: ApiOrder[];
}

export interface ApiOrder {
  id: string;
  order_id: string;
  customer_id: string;
  user_id: string;
  package_id: string;
  location_id: string;
  vehicle_id: string;
  wash_type: string;
  list_price: string;
  discount: string;
  voucher_code: string;
  final_price: string;
  appointment_time: string;
  source: string;
  order_status: string;
  payment_status: string;
  stripe_payment_intent_id: string | null;
  status: boolean;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  customer_name: string;
  customer_email: string;
  customer_contact: string;
  user_name: string;
  make: string;
  model: string;
  license_plate: string;
}

export interface Order {
  id: string;
  customerId?: string;
  orderId: string;
  status: OrderStatus;
  dateTime: string;
  customerName: string;
  washType: string;
  email: string;
  phone: string;
  price: string;
  listPrice: string;
  voucherCode?: string;
  discount: string;
  source?: string;
  vehicleInfo: string;
  barCode?: string;
  licensePlate: string;
  transactionType?: string; // 'Single' or 'Membership'
  washCount?: string; // e.g., 'Unlimited (2 redeemed)'
  vinNumber?: string; // Vehicle Identification Number
  isFamilyPlanVehicle?: boolean; // Whether this is a family plan vehicle
}

export interface OrderStats {
  title: string;
  value: string | number;
  icon: string;
  color: string;
}

export interface OrderFilters {
  carWashType: {
    monthlyMembership: boolean;
    singleWash: boolean;
  };
  status: {
    completed: boolean;
    pending: boolean;
    canceled: boolean;
    scheduled: boolean;
    inProgress: boolean;
  };
  source: {
    wayCom: boolean;
    scanAndGo: boolean;
    wayApp: boolean;
    website: boolean;
  };
}

export interface StatusFilters {
  completed: boolean;
  inProgress: boolean;
  scheduled: boolean;
  cancelled: boolean;
  pending: boolean;
}

export interface WashTypeFilters {
  singleWash: boolean;
  unlimitedWash: boolean;
}

export interface WashType {
  label: string;
  value: string;
  color: string;
}

export interface OrderPaginationParams {
  page: number;
  limit: number;
  searchTerm?: string;
  location?: string;
}

export interface OrderSearchOptions {
  customerName?: boolean;
  email?: boolean;
  phone?: boolean;
  voucherCode?: boolean;
  orderId?: boolean;
  barCode?: boolean;
  licensePlate?: boolean;
}
