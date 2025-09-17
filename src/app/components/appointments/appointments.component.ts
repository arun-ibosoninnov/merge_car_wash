import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';



export interface Appointment {
  id: string;
  package_name: string;
  make: string;
  model: string;
  year: number;
  default_vehicle: boolean;
  branch: string;
  final_price: string;
  created_at: string;
  wash_type: string;
  current_period_end: string;
  appointment_status: string;
  single_list_price: string;
}

export interface AppointmentApiResponse {
  status: boolean;
  data: Appointment[];
}

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './appointments.component.html',
  styleUrls: ['./appointments.component.scss']
})
/**
 * Appointments Component
 * 
 * Displays a customer's appointment history with loading states and error handling.
 * 
 * @example
 * <app-appointments [customerId]="selectedCustomerId"></app-appointments>
 */
export class AppointmentsComponent implements OnInit {
  @Input() customerId: string = '';
  
  appointments: Appointment[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private apiService: ApiService,
    private router: Router
  ) { }

  ngOnInit(): void {
    if (this.customerId) {
      this.loadAppointments();
    }
  }

  loadAppointments(): void {
    if (!this.customerId) {
      this.error = 'Customer ID not found';
      return;
    }

    this.loading = true;
    this.error = null;

    this.apiService.getAppointmentHistory(this.customerId).subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.appointments = response.data;
        } else {
          this.error = 'Failed to load appointments';
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading appointments:', error);
        this.error = 'Failed to load appointments. Please try again.';
        this.loading = false;
      }
    });
  }



  onViewAppointment(appointmentId: string): void {
    console.log('Viewing appointment:', appointmentId);
    // Implement view appointment logic here
    this.router.navigate(['/appointments'], { queryParams: { appointmentId: appointmentId } });
  }

  getStatusClass(appointment: Appointment): string {
    const endDate = new Date(appointment.current_period_end);
    const now = new Date();
    return endDate > now ? 'upcoming' : 'completed';
  }

  getStatusText(appointment: Appointment): string {
    const endDate = new Date(appointment.current_period_end);
    const now = new Date();
    return endDate > now ? 'UPCOMING' : 'COMPLETED';
  }

  getFormattedPrice(appointment: Appointment): string {
    const price = parseFloat(appointment.single_list_price);
    return `$${price.toFixed(2)}`;
  }

  getFormattedDate(appointment: Appointment): string {
    const date = new Date(appointment.created_at);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  getVehicleInfo(appointment: Appointment): string {
    return `${appointment.year} ${appointment.make} ${appointment.model}`;
  }

  getLocationInfo(appointment: Appointment): string {
    return appointment.branch;
  }

  getWashTypeDisplay(washType: string): string {
    switch (washType) {
      case 'monthly_membership':
        return '/month';
      case 'weekly_membership':
        return '/week';
      case 'daily_membership':
        return '/day';
      case 'one_time':
        return '/wash';
      default:
        return '/wash';
    }
  }

  retry(): void {
    this.loadAppointments();
  }
} 