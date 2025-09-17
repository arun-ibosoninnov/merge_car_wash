import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { LoggerService } from '../services/logger.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router,
    private logger: LoggerService
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    // Check if user data exists in local storage
    const userData = this.authService.user();
    
    if (!userData || !userData.token) {
      this.logger.info('Access denied - No valid user token', { route: state.url }, 'AuthGuard');
      this.redirectToLogin(state.url);
      return false;
    }

    // Validate token with server
    return this.authService.validateToken().pipe(
      map((response) => {
        if (response && response.status) {
          this.logger.debug('Access granted - Valid token', { route: state.url }, 'AuthGuard');
          return true;
        } else {
          this.logger.warn('Access denied - Invalid token response', { route: state.url }, 'AuthGuard');
          this.redirectToLogin(state.url);
          return false;
        }
      }),
      catchError((error) => {
        this.logger.error('Access denied - Token validation failed', { error, route: state.url }, 'AuthGuard');
        this.redirectToLogin(state.url);
        return of(false);
      })
    );
  }

  private redirectToLogin(returnUrl: string): void {
    this.logger.info('Redirecting to login', { returnUrl }, 'AuthGuard');
    this.router.navigate(['/login'], { 
      queryParams: { returnUrl } 
    });
  }
} 