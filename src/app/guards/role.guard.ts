import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { RoleService } from '../services/role.service';
import { LoggerService } from '../services/logger.service';
import { UserRole } from '../shared/types/role.interface';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  private authService = inject(AuthService);
  private roleService = inject(RoleService);
  private router = inject(Router);
  private logger = inject(LoggerService);

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    // Check if user data exists in local storage
    const userData = this.authService.user();
    
    if (!userData || !userData.token) {
      this.logger.info('Access denied - No valid user token', { route: state.url }, 'RoleGuard');
      this.redirectToLogin(state.url);
      return false;
    }

    // Get user role from the role service
    const userRole = this.roleService.getCurrentUserRole();
    
    if (!userRole) {
      this.logger.warn('Access denied - No user role found', { route: state.url }, 'RoleGuard');
      this.redirectToLogin(state.url);
      return false;
    }

    // Check if user has permission to access this route
    const hasPermission = this.roleService.hasRoutePermission(state.url, userRole);
    
    if (!hasPermission) {
      this.logger.warn('Access denied - Insufficient permissions', { 
        route: state.url, 
        userRole 
      }, 'RoleGuard');
      
      // Redirect to appropriate dashboard based on role
      const defaultRoute = this.roleService.getDefaultRoute(userRole);
      this.router.navigate([defaultRoute]);
      return false;
    }

    this.logger.debug('Access granted - User has permission', { 
      route: state.url, 
      userRole 
    }, 'RoleGuard');
    
    return true;
  }

  private redirectToLogin(returnUrl: string): void {
    this.logger.info('Redirecting to login', { returnUrl }, 'RoleGuard');
    this.router.navigate(['/login'], { 
      queryParams: { returnUrl } 
    });
  }
}
