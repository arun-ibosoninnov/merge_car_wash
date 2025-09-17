export enum UserRole {
  ADMIN = 'admin',
  STAFF = 'staff'
}

export interface RolePermissions {
  canViewDashboard: boolean;
  canManageUsers: boolean;
  canManageAppointments: boolean;
  canViewReports: boolean;
  canManageSettings: boolean;
  canViewAttendance: boolean;
  canManageAttendance: boolean;
  canViewAnalytics: boolean;
  canManagePackages: boolean;
  canManageCustomers: boolean;
  canViewCRM: boolean;
  canManageFleet: boolean;
  canManageEmployees: boolean;
}

export interface RoleConfig {
  role: UserRole;
  displayName: string;
  defaultRoute: string;
  allowedRoutes: string[];
  permissions: RolePermissions;
}

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  [UserRole.ADMIN]: {
    role: UserRole.ADMIN,
    displayName: 'Administrator',
    defaultRoute: '/dashboard',
    allowedRoutes: [
      '/dashboard', '/users', '/appointments', '/reports', '/settings', 
      '/profile', '/package', '/orders', '/customer', '/fleet', 
      '/employee', '/sales'
    ],
    permissions: {
      canViewDashboard: true,
      canManageUsers: true,
      canManageAppointments: true,
      canViewReports: true,
      canManageSettings: true,
      canViewAttendance: false,
      canManageAttendance: false,
      canViewAnalytics: true,
      canManagePackages: true,
      canManageCustomers: true,
      canViewCRM: true,
      canManageFleet: true,
      canManageEmployees: true
    }
  },
  [UserRole.STAFF]: {
    role: UserRole.STAFF,
    displayName: 'Staff',
    defaultRoute: '/attendance',
    allowedRoutes: [
      '/attendance', '/appointments', '/orders', '/profile', 
      '/rewards', '/sales'
    ],
    permissions: {
      canViewDashboard: false,
      canManageUsers: false,
      canManageAppointments: true,
      canViewReports: false,
      canManageSettings: false,
      canViewAttendance: true,
      canManageAttendance: false,
      canViewAnalytics: false,
      canManagePackages: false,
      canManageCustomers: false,
      canViewCRM: false,
      canManageFleet: false,
      canManageEmployees: false
    }
  }
};