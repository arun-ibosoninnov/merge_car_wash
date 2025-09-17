import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { RoleService } from '../../services/role.service';
import { CommonModule } from '@angular/common';
import { LoginLayoutComponent } from '../../components/login-layout/login-layout.component';
import { LoginFormComponent } from '../../components/login-form/login-form.component';
import { SwitchAccountComponent, SavedUser } from '../../components/switch-account/switch-account.component';
import { ActiveAccountModalComponent } from '../../components/active-account-modal/active-account-modal.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    LoginLayoutComponent,
    LoginFormComponent,
    SwitchAccountComponent,
    ActiveAccountModalComponent
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  alreadyLoggedIn = false;
  savedUsers: SavedUser[] = [];
  
  constructor(
    public authService: AuthService, 
    private router: Router,
    private roleService: RoleService
  ) { }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('userData');
      console.log(userData);
      if (userData) {
        this.authService.validateToken().subscribe({
          next: () => {
            // Let the auth service handle role-based redirection
            const userData = this.authService.user();
            if (userData?.role) {
              const defaultRoute = this.roleService.getDefaultRoute(userData.role);
              this.router.navigate([defaultRoute]);
            } else {
              this.router.navigate(['/dashboard']);
            }
          },
          error: () => {
            // Token is invalid, stay on login page
          }
        });
      }

      const savedUsersData = localStorage.getItem('saved_user');
      if (savedUsersData) {
        const allUsers: SavedUser[] = JSON.parse(savedUsersData);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentUsers = allUsers.filter(user => {
          if (user.date) {
            const userDate = new Date(user.date);
            return userDate > thirtyDaysAgo;
          }
          // Keep users that don't have a date property, for backwards compatibility
          return true; 
        });

        localStorage.setItem('saved_user', JSON.stringify(recentUsers));

        this.savedUsers = recentUsers;
        if (this.savedUsers.length > 0) {
          this.alreadyLoggedIn = true;
        }
      }
    }
  }

  handleUseAnotherAccount() {
    this.alreadyLoggedIn = false;
  }

  onProceed(): void {
    this.authService.forceLogin().subscribe({
      error: (err) => {
        console.error('Force login failed:', err);
      }
    });
  }

  onCancel(): void {
    this.authService.cancelForceLogin();
  }
}
