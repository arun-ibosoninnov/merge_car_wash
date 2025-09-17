export interface Employee {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  designation: string;
  emp_status: boolean;
  branch: string | null;
  created_at: string;
  updated_at: string;
  total_appointments: string;
  total_orders?: string;
  profile_image?: string;
}

export interface EmployeeStats {
  title: string;
  value: string | number;
  icon: string;
  color: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
}

export interface EmployeeFilters {
  status: {
    active: boolean;
    inactive: boolean;
  };
  location: {
    mainBranch: boolean;
    downtownBranch: boolean;
  };
}

export interface StatusFilters {
  active: boolean;
  inactive: boolean;
}

export interface EmployeeResponse {
  employees: Employee[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}

export interface EmployeeApiResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    data: Employee[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

// Shift-related interfaces
export interface Shift {
  id: string;
  user_id: string;
  shift_name: string;
  status: boolean;
  created_at: string;
  updated_at: string;
  working_days: string;
  off_days: string;
}

export interface ShiftDay {
  day_of_week: string;
  start_time: string | null;
  end_time: string | null;
  is_working: boolean;
}

export interface CreateShiftRequest {
  shift_name: string;
  days: ShiftDay[];
}

export interface CreateShiftResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    shift: {
      id: string;
      user_id: string;
      shift_name: string;
      status: boolean;
      created_at: string;
      updated_at: string;
    };
    days: Array<{
      id: string;
      shift_id: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      is_working: boolean;
      created_at: string;
      updated_at: string;
    }>;
  };
}

export interface ShiftApiResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: Shift[];
}

export interface ShiftStats {
  title: string;
  value: string | number;
  icon: string;
  color: string;
}

export type TabType = 'employees' | 'shifts' | 'shift-schedule' | 'rewards';

// Shift Schedule interfaces
export interface ShiftSchedule {
  schedule_id: string;
  employee_id: string;
  employee_name: string;
  shift_name: string;
  working_days: string;
}

export interface ShiftScheduleApiResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: ShiftSchedule[];
}

export interface ShiftScheduleFilters {
  period?: string;
  search?: string;
}

// Reward-related interfaces
export interface EmployeeReward {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_code: string;
  profile_image?: string;
  total_rewards_earned: number;
  membership_rewards: number;
  single_wash_rewards: number;
  created_at: string;
  updated_at: string;
}


export interface RewardStats {
  title: string;
  value: string | number;
  icon: string;
  color: string;
}

export interface RewardFilters {
  period?: string;
  search?: string;
}

export interface RewardApiResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    rewards: EmployeeReward[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}