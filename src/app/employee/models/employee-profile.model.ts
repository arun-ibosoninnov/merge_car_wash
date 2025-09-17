export interface EmployeeProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  created_at: string;
  phone_number: string;
  designation: string;
  start_date: string;
  link: string;
  emp_status: boolean;
  status: boolean;
  location_id: string;
  picture_url?: string;
}

import { ApiResponse } from '../../shared/types';

export type EmployeeProfileResponse = ApiResponse<EmployeeProfile>;
