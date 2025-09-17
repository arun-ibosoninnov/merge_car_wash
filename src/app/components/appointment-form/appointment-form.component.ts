import { Component, OnInit, Output, EventEmitter, Input, OnChanges, SimpleChanges } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { DropdownModule } from 'primeng/dropdown';
import { ProfileService } from '../../services/profile.service';
import { ApiService } from '../../services/api.service';
import { MessageService } from 'primeng/api';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { CustomDatePickerComponent, TimeSlot } from '../custom-date-picker/custom-date-picker.component';

interface AppointmentFormData {
  location: string;
  staff: string;
  date: Date | null;
  duration: string;
}

@Component({
  selector: 'app-appointment-form',
  templateUrl: './appointment-form.component.html',
  styleUrls: ['./appointment-form.component.scss'],
  standalone: true,
  imports: [CustomDatePickerComponent, ReactiveFormsModule, CommonModule, DropdownModule]
})
export class AppointmentFormComponent implements OnInit, OnChanges {
  @Output() formValidityChange = new EventEmitter<boolean>();
  @Output() formDataChange = new EventEmitter<AppointmentFormData>();
  @Input() initialData: AppointmentFormData = {
    location: '',
    staff: '',
    date: null,
    duration: ''
  };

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
    { time: '18:00', displayTime: '06:00 PM', available: true },
    { time: '18:30', displayTime: '06:30 PM', available: true }
  ];

  constructor(
    private profileService: ProfileService, 
    private apiService: ApiService, 
    private messageService: MessageService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.createForm();
    this.loadLocations();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialData'] && this.appointmentForm) {
      // Update form values when initialData changes
      this.appointmentForm.patchValue(this.initialData, { emitEvent: false });
      // Load staff if location is already selected
      if (this.initialData.location) {
        this.onLocationChange(this.initialData.location);
      }
    }
  }

  createForm(): void {
    this.appointmentForm = this.fb.group({
      location: [this.initialData.location, [Validators.required]],
      staff: [this.initialData.staff, [Validators.required]],
      date: [this.initialData.date, [Validators.required, this.futureDateTimeValidator]],
      duration: [this.initialData.duration, [Validators.required]]
    });

    // Emit form validity changes
    this.appointmentForm.statusChanges.subscribe(() => {
      this.formValidityChange.emit(this.appointmentForm.valid);
    });

    // Emit form data changes
    this.appointmentForm.valueChanges.subscribe((value) => {
      this.formDataChange.emit(value);
    });

    // Emit initial validity and data
    this.formValidityChange.emit(this.appointmentForm.valid);
    this.formDataChange.emit(this.appointmentForm.value);
  }

  loadLocations(): void {
    this.profileService.locations$.subscribe(locations => {
      if (locations) {
        this.locations = locations.map(loc => ({ label: loc.branch, value: loc.id }));
      }
    });
    this.profileService.loadLocations();
  }

  onLocationChange(locationId?: string): void {
    const selectedLocation = locationId || this.appointmentForm.get('location')?.value;
    if (selectedLocation) {
      this.apiService.getEmployeesByLocation(selectedLocation).subscribe(response => {
        if (response.status && Array.isArray(response.data)) {
          this.staff = response.data.map((employee: { first_name: string;  last_name: string; id: string; }) => ({
            label: employee.first_name + ' ' + employee.last_name,
            value: employee.id
          }));
        } else {
          this.staff = [];
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No staff found' });
        }
      });
    } else {
      this.staff = [];
    }
  }

  getFieldError(fieldName: string): string {
    const field = this.appointmentForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldLabel(fieldName)} is required`;
      if (field.errors['pastDateTime']) return 'Please select a future date and time';
    }
    return '';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      location: 'Location',
      staff: 'Staff',
      date: 'Date & Time',
      duration: 'Duration'
    };
    return labels[fieldName] || fieldName;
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
