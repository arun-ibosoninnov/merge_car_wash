import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { RoleService } from './services/role.service';
import { UserRole } from './shared/types/role.interface';

// Auth Components
import { LoginComponent } from './auth/login/login.component';
import { ForgotPasswordComponent } from './auth/forgot-password/forgot-password.component';
import { ResendEmailComponent } from './auth/resend-email/resend-email.component';
import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';

// Main Components
import { DashboardComponent } from './dashboard/dashboard.component';
import { ProfileComponent } from './profile/profile.component';
import { CustomerComponent } from './customer/customer.component';
import { PackageComponent } from './package/package.component';
import { OrdersComponent } from './orders/orders.component';
import { EmployeeComponent } from './employee/employee.component';
import { FleetComponent } from './fleet/fleet.component';
import { AttendanceComponent } from './attendance/attendance.component';
import { AdminAppointmentsComponent } from './appointments/admin-appointments.component';
import { StaffAppointmentsComponent } from './appointments/staff-appointments.component';
import { RewardsComponent } from './rewards/rewards.component';
import { SalesComponent } from './sales/sales.component';

// Conditional component function
function getConditionalAppointmentsComponent() {
  // Get user role from localStorage to avoid dependency injection issues
  const userData = localStorage.getItem('userData');
  if (userData) {
    const parsedUserData = JSON.parse(userData);
    const userRole = parsedUserData.role;
    
    if (userRole === UserRole.ADMIN) {
      return AdminAppointmentsComponent;
    }
  }
  
  // Default to staff component
  return StaffAppointmentsComponent;
}

export const routes: Routes = [
  // Public routes
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: 'forgot-password',
    component: ForgotPasswordComponent,
  },
  {
    path: 'resend-email',
    component: ResendEmailComponent,
  },
  {
    path: 'reset-password',
    component: ResetPasswordComponent,
  },
  
  // Protected routes - Admin only
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'customer',
    component: CustomerComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'package',
    component: PackageComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'employee',
    component: EmployeeComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'fleet',
    component: FleetComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  
  // Protected routes - Staff only
  {
    path: 'attendance',
    component: AttendanceComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  
  // Protected routes - Shared (Admin & Staff)
  {
    path: 'appointments',
    component: getConditionalAppointmentsComponent(),
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'orders',
    component: OrdersComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'rewards',
    component: RewardsComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'sales',
    component: SalesComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  {
    path: 'settings',
    component: ProfileComponent,
    canActivate: [AuthGuard, RoleGuard]
  },
  
  // Default routes
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: '/login'
  }
];