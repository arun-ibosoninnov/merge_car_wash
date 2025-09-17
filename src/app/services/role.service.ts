import { Injectable, signal, computed } from '@angular/core';
import { UserRole, ROLE_CONFIGS, RoleConfig, RolePermissions } from '../shared/types/role.interface';
import { AuthService } from './auth.service';
import { LoggerService } from './logger.service';
import { toObservable } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private currentUserRole = signal<UserRole | null>(null);
  private userPermissions = signal<RolePermissions | null>(null);
  
  // Expose signals as observables for components
  currentUserRole$ = toObservable(this.currentUserRole);
  userPermissions$ = toObservable(this.userPermissions);

  constructor(
    private logger: LoggerService
  ) {
    // Don't initialize here to avoid circular dependency
    // Initialize when needed
  }

  private initializeUserRole(userData?: any): void {
    // Check current user and set role
    if (userData) {
      this.loadUserRole(userData);
    } else {
      this.currentUserRole.set(null);
      this.userPermissions.set(null);
    }
  }

  private loadUserRole(userData: any): void {
    // This would typically come from the user profile or API
    // For now, we'll determine role based on user data or API response
    if (userData) {
      // Check if role is stored in user data
      const role = (userData as any).role as UserRole;
      
      if (role && Object.values(UserRole).includes(role)) {
        this.setUserRole(role);
      } else {
        // Default to admin if no role is specified (for backward compatibility)
        this.logger.warn('No valid role found in user data, defaulting to admin', { userData }, 'RoleService');
        this.setUserRole(UserRole.ADMIN);
      }
    }
  }

  setUserRole(role: UserRole): void {
    this.currentUserRole.set(role);
    const roleConfig = ROLE_CONFIGS[role];
    this.userPermissions.set(roleConfig.permissions);
    
    this.logger.info('User role set', { role, permissions: roleConfig.permissions }, 'RoleService');
  }

  getCurrentUserRole(): UserRole | null {
    return this.currentUserRole();
  }

  getUserPermissions(): RolePermissions | null {
    return this.userPermissions();
  }

  getRoleConfig(role: UserRole): RoleConfig {
    return ROLE_CONFIGS[role];
  }

  getDefaultRoute(role: UserRole): string {
    return ROLE_CONFIGS[role].defaultRoute;
  }

  hasRoutePermission(route: string, role: UserRole): boolean {
    const roleConfig = ROLE_CONFIGS[role];
    return roleConfig.allowedRoutes.includes(route);
  }

  hasPermission(permission: keyof RolePermissions): boolean {
    const permissions = this.userPermissions();
    return permissions ? permissions[permission] : false;
  }

  isAdmin(): boolean {
    return this.currentUserRole() === UserRole.ADMIN;
  }

  isStaff(): boolean {
    return this.currentUserRole() === UserRole.STAFF;
  }

  getDisplayRole(): string {
    const role = this.currentUserRole();
    return role ? ROLE_CONFIGS[role].displayName : 'User';
  }
}
