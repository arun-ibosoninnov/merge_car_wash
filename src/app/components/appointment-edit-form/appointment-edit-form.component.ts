import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { Appointment, UpdateAppointmentPayload } from '../../models/appointment.model';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { ProfileService } from '../../services/profile.service';
import { ApiService } from '../../services/api.service';
import { MessageService } from 'primeng/api';
import { CustomDatePickerComponent, TimeSlot } from '../custom-date-picker/custom-date-picker.component';

interface AppointmentEditFormData {
  location: string;
  staff: string;
  date: Date | null;
  duration: string;
}

@Component({
  selector: 'app-appointment-edit-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule, CustomDatePickerComponent],
  templateUrl: './appointment-edit-form.component.html',
  styleUrls: ['./appointment-edit-form.component.scss']
})
export class AppointmentEditFormComponent implements OnInit, OnChanges {
  @Input() appointment: Appointment | null = null;
  @Output() cancel = new EventEmitter<void>();
  @Output() save = new EventEmitter<UpdateAppointmentPayload>();

  appointmentForm!: FormGroup;
  locations: { label: string, value: string }[] = [];
  staff: { label: string, value: string }[] = [];

  durationOptions = [
    { label: '30 Minutes', value: '30m' },
    { label: '1 Hour', value: '1h' },
    { label: '1 Hour 30 Minutes', value: '1h30m' },
    { label: '2 Hours', value: '2h' }
  ];

  // Custom time slots for the date picker
  timeSlots: TimeSlot[] = [
    { time: '08:00', displayTime: '08:00 AM', available: true },
    { time: '08:30', displayTime: '08:30 AM', available: true },
    { time: '09:00', displayTime: '09:00 AM', available: true },
    { time: '09:30', displayTime: '09:30 AM', available: true },
    { time: '10:00', displayTime: '10:00 AM', available: true },
    { time: '10:30', displayTime: '10:30 AM', available: true },
    { time: '11:00', displayTime: '11:00 AM', available: true },
    { time: '11:30', displayTime: '11:30 AM', available: true },
    { time: '12:00', displayTime: '12:00 PM', available: true },
    { time: '12:30', displayTime: '12:30 PM', available: true },
    { time: '13:00', displayTime: '01:00 PM', available: true },
    { time: '13:30', displayTime: '01:30 PM', available: true },
    { time: '14:00', displayTime: '02:00 PM', available: true },
    { time: '14:30', displayTime: '02:30 PM', available: true },
    { time: '15:00', displayTime: '03:00 PM', available: true },
    { time: '15:30', displayTime: '03:30 PM', available: true },
    { time: '16:00', displayTime: '04:00 PM', available: true },
    { time: '16:30', displayTime: '04:30 PM', available: true },
    { time: '17:00', displayTime: '05:00 PM', available: true },
    { time: '17:30', displayTime: '05:30 PM', available: true },
    { time: '18:00', displayTime: '06:00 PM', available: true }
  ];

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private apiService: ApiService,
    private messageService: MessageService
  ) { }

  ngOnInit(): void {
    this.createForm();
    this.loadLocations();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['appointment'] && this.appointment && this.appointmentForm) {
      this.populateForm();
    }
  }

  createForm(): void {
    this.appointmentForm = this.fb.group({
      location: ['', [Validators.required]],
      staff: ['', [Validators.required]],
      date: [null, [Validators.required, this.futureDateTimeValidator]],
      duration: ['', [Validators.required]]
    });

    // Listen for location changes to load staff
    this.appointmentForm.get('location')?.valueChanges.subscribe(locationId => {
      if (locationId) {
        this.onLocationChange(locationId);
      } else {
        this.staff = [];
      }
    });
  }

  populateForm(): void {
    if (!this.appointment) return;

    // Find location by name
    const location = this.locations.find(loc => loc.label === this.appointment?.branch);
    const locationId = location?.value || '';

    // Convert duration to format expected by dropdown
    const duration = this.convertDurationToDropdownFormat(this.appointment?.duration);

    // Convert appointment time to Date object
    const appointmentDate = this.appointment?.appointment_time ? new Date(this.appointment.appointment_time) : null;

    // First set the location to trigger staff loading
    this.appointmentForm.patchValue({
      location: locationId,
      date: appointmentDate,
      duration: duration
    });

    // If we have a location, load staff and then set the staff value
    if (locationId) {
      this.onLocationChange(locationId);
      
      // Wait for staff to be loaded, then set the staff value
      setTimeout(() => {
        const staffMember = this.staff.find(s => s.label === this.appointment?.employee_name);
        const staffId = staffMember?.value || '';
        this.appointmentForm.patchValue({ staff: staffId });
      }, 100);
    }
  }

  loadLocations(): void {
    this.profileService.locations$.subscribe(locations => {
      console.log('locations rtrt', locations);
      this.locations = locations.map((location: any) => ({
        label: location.branch,
        value: location.id
      }));
      
      // If we have an appointment, populate the form after locations are loaded
      if (this.appointment) {
        this.populateForm();
      }
    });
    this.profileService.loadLocations();
  }

  onLocationChange(locationId: string): void {
    if (locationId) {
      this.apiService.getEmployeesByLocation(locationId).subscribe(response => {
        if (response.status && Array.isArray(response.data)) {
          this.staff = response.data.map((employee: { first_name: string; last_name: string; id: string; }) => ({
            label: employee.first_name + ' ' + employee.last_name,
            value: employee.id
          }));
        } else {
          this.staff = [];
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No staff found for this location' });
        }
      });
    } else {
      this.staff = [];
    }
  }

  convertDurationToDropdownFormat(duration: any): string {
    if (!duration || typeof duration.minutes !== 'number') {
      return '';
    }
    
    const minutes = duration.minutes;
    if (minutes === 30) return '30m';
    if (minutes === 60) return '1h';
    if (minutes === 90) return '1h30m';
    if (minutes === 120) return '2h';
    
    return '';
  }

  convertDropdownFormatToDurationString(durationValue: string): string {
    switch (durationValue) {
      case '30m': return '30 minutes';
      case '1h': return '60 minutes';
      case '1h30m': return '90 minutes';
      case '2h': return '120 minutes';
      default: return '60 minutes';
    }
  }

  formatDuration(duration: { minutes: number } | undefined | null): string {
    if (!duration || typeof duration.minutes !== 'number') {
      return 'N/A';
    }
    const hours = Math.floor(duration.minutes / 60);
    const minutes = duration.minutes % 60;
    
    let result = '';
    if (hours > 0) {
      result += `${hours} hour${hours > 1 ? 's' : ''} `;
    }
    if (minutes > 0) {
      result += `${minutes} minute${minutes > 1 ? 's' : ''}`;
    }
    return result.trim();
  }

  getFieldError(fieldName: string): string {
    const field = this.appointmentForm.get(fieldName);
    if (field?.errors && field?.touched) {
      if (field.errors['required']) {
        return 'This field is required';
      }
      if (field.errors['pastDateTime']) {
        return 'Please select a future date and time';
      }
    }
    return '';
  }

  onCancel() {
    this.cancel.emit();
  }

  onSave() {
    if (this.appointmentForm.valid && this.appointment) {
      const formValue = this.appointmentForm.value;
      
      // Create update payload using the specified structure
      const updatePayload: UpdateAppointmentPayload = {
        appointment_status: this.appointment.appointment_status === 'pending' ? 'confirmed' : this.appointment.appointment_status,
        employee_id: formValue.staff,
        customer_id: this.appointment.customer_id,
        vehicle_id: this.appointment.vehicle_id, // vehicle_id is not available in the Appointment interface
        package_id: this.appointment.package_id,
        location_id: formValue.location,
        appointment_time: formValue.date ? formValue.date.toISOString() : '',
        source: this.appointment.source || 'web',
        duration: this.convertDropdownFormatToDurationString(formValue.duration)
      };

      this.save.emit(updatePayload);
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.appointmentForm.controls).forEach(key => {
        const control = this.appointmentForm.get(key);
        control?.markAsTouched();
      });
      
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in all required fields correctly.'
      });
    }
  }

  private futureDateTimeValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) {
      return null; // Let required validator handle empty values
    }

    const selectedDate = new Date(control.value);
    const now = new Date();
    
    // Check if the selected date/time is in the past
    if (selectedDate <= now) {
      return { pastDateTime: true };
    }
    
    return null;
  }
}
