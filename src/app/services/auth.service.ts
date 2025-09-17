import { Injectable, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap, catchError, of, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { HttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { LoggerService } from './logger.service';
import { UserData, LoginCredentials } from '../shared/types';
import { RoleService } from './role.service';
import { UserRole } from '../shared/types/role.interface';


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  user = signal<any>(null);
  public showForceLoginModal = signal(false);
  private pendingCredentials = signal<any>(null);

  private apiUrl = 'https://api.dev.carwash.iboson.io/api';
  private roleService = inject(RoleService);

  constructor(
    private apiService: ApiService, 
    private router: Router, 
    private http: HttpClient, 
    private messageService: MessageService,
    private logger: LoggerService
  ) { 
    this.loadUserFromStorage();
  }

  validateToken(): Observable<any> {
    return this.apiService.get('user/validate-token').pipe(
      tap((response: any) => {
        if (response.status === true && response.user) {
          const localData = localStorage.getItem('userData');
          if (localData) {
            const userData = JSON.parse(localData);
            userData.email = response.user.email;
            this.setUser(userData);
          }
        } else {
          this.logout();
          const message = response.reason || 'Your session has expired. Please login again.';
          this.messageService.add({ severity: 'error', summary: 'Error', detail: message, life: 3000 });
          throw new Error(response.message || 'Token is invalid');
        }
      }),
      catchError(error => {
        this.logout();
        const reason = error?.error?.reason || 'Your session has expired. Please login again.';
        this.messageService.add({ severity: 'error', summary: 'You’ve been logged out', detail: reason, life: 3000 });
        return throwError(() => new Error(error?.error?.message || 'Token validation failed'));
      })
    );
  }

  logout(): void {
    this.apiService.logout().subscribe(() => {
      
      
    });
    localStorage.removeItem('userData');
      this.router.navigate(['/login']);
  }

  setUser(userData: any): void {
    this.user.set(userData);
    if (typeof window !== 'undefined') {
      localStorage.setItem('userData', JSON.stringify(userData));
    }
  }

  login(credentials: { email: string, password: string, rememberMe: boolean }, force: boolean = false): Observable<any> {
    const payload = {
      email: credentials.email,
      password: credentials.password,
      force_logout: force,
    };
    return this.apiService.post('user/login', payload).pipe(
      tap((response: any) => {
        if (response.status === true && response.data) {
          this.handleLoginSuccess(response.data, credentials.rememberMe);
        } else {
          throw new Error(response.message || 'Login failed');
        }
      }),
      catchError(error => {
        if (error.status === 409 || (error.error && error.error.status_code === 409)) {
          this.pendingCredentials.set(credentials);
          this.showForceLoginModal.set(true);
          return of(null);
        }
        return throwError(() => error.error || new Error('An unknown error occurred'));
      })
    );
  }

  forceLogin(): Observable<any> {
    const credentials = this.pendingCredentials();
    if (credentials) {
      this.showForceLoginModal.set(false);
      return this.login(credentials, true);
    }
    return of(null);
  }

  cancelForceLogin(): void {
    this.showForceLoginModal.set(false);
    this.pendingCredentials.set(null);
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/user/forgot-password`, { email });
  }

  resetPassword(password: string, token: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/user/reset-password`, { password, token });
  }

  private handleLoginSuccess(data: any, rememberMe: boolean): void {
    const userData = {
      token: data.token,
      email: data.user.email,
      name: data.user.name,
      profileImage:  data.user.picture_url || 'assets/images/switch-account/Frame%201171276019.svg',
      is_remember: rememberMe,
      date: new Date(),
      role: data.user.role || 'admin' // Include role in user data
    };

    const savedUsersRaw = localStorage.getItem('saved_user');
    let savedUsers: any[] = [];
    if (savedUsersRaw) {
      try {
        let parsedData = JSON.parse(savedUsersRaw);
        if (!Array.isArray(parsedData)) {
          parsedData = [parsedData];
        }
        savedUsers = parsedData;
      } catch (error) {
        this.logger.error('Error parsing saved users from localStorage', error, 'AuthService');
        savedUsers = [];
      }
    }

    const userIndex = savedUsers.findIndex(user => user.email === userData.email);
    const isAlreadySaved = userIndex > -1;

    if (rememberMe || isAlreadySaved) {
      userData.is_remember = true;
      this.setUser(userData);
      
      if (isAlreadySaved) {
        savedUsers[userIndex] = userData;
      } else {
        savedUsers.push(userData);
      }
      localStorage.setItem('saved_user', JSON.stringify(savedUsers));
    } else {
      this.setUser(userData);
    }
    
    // Set user role in role service
    const userRole = data.user.role as UserRole || UserRole.ADMIN;
    this.roleService.setUserRole(userRole);
    
    // Navigate to appropriate dashboard based on role
    const defaultRoute = this.roleService.getDefaultRoute(userRole);
    this.router.navigate([defaultRoute]);
    this.pendingCredentials.set(null);
  }
  private loadUserFromStorage(): void {
    const localData = localStorage.getItem('userData');
    if (localData) {
      const userData = JSON.parse(localData);
      this.user.set(userData);
      
      // Set user role if available
      if (userData.role) {
        const userRole = userData.role as UserRole;
        this.roleService.setUserRole(userRole);
      } else {
        // Default to admin if no role is specified
        this.roleService.setUserRole(UserRole.ADMIN);
      }
      return;
    }

        // const sessionData = sessionStorage.getItem('userData');
        // if (sessionData) {
        //   const userData = JSON.parse(sessionData);
        //   this.user.set(userData);
        // }
  }
}
