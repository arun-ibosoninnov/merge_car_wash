export interface Appointment {
  id: string;
  appointment_time: string;
  appointment_code: string;
  appointment_status: 'completed' | 'confirmed' | 'pending' | 'cancelled';
  branch: string;
  created_at: string;
  customer_id: string;
  customer_name: string;
  duration: {
    minutes?: number;
    hours?: number;
  };
  employee_id: string;
  employee_name: string;
  location_id: string;
  package_id: string;
  package_name: string;
  source: string;
  updated_at: string;
  canMarkComplete?: boolean;
  // Vehicle information (from API)
  vehicle_id?: string;
  vehicle_make?: string;
  vehicle_model?: string;
  vehicle_year?: number;
  vehicle_license_plate?: string;
  vehicle_vin?: string;
  price: string;
}

export interface GetAppointmentsParams {
  appointment_status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  employee_name?: string;
  branch?: string;
  package_name?: string;
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateAppointmentPayload {
  employee_id: string;
  customer_id: string;
  vehicle_id: string;
  package_id: string;
  location_id: string;
  appointment_time: string;
  source: string;
  duration: string;
}

export interface UpdateAppointmentPayload {
  appointment_status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  employee_id?: string;
  customer_id?: string;
  vehicle_id?: string;
  package_id?: string;
  location_id?: string;
  appointment_time?: string;
  source?: string;
  duration?: string;
}
