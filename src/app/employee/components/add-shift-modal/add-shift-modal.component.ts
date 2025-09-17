import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeeService } from '../../services/employee.service';
import { CreateShiftRequest } from '../../models/employee.models';

export interface ShiftDay {
  day: string;
  status: 'Working' | 'Day off';
  startTime: string;
  endTime: string;
}

export interface AddShiftFormData {
  shift_name: string;
  days: ShiftDay[];
}

@Component({
  selector: 'app-add-shift-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-shift-modal.component.html',
  styleUrls: ['./add-shift-modal.component.scss']
})
export class AddShiftModalComponent {
  @Input() isVisible = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() saveShift = new EventEmitter<AddShiftFormData>();

  shiftForm: AddShiftFormData = {
    shift_name: '',
    days: [
      { day: 'Monday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
      { day: 'Tuesday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
      { day: 'Wednesday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
      { day: 'Thursday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
      { day: 'Friday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
      { day: 'Saturday', status: 'Day off', startTime: '9:00 AM', endTime: '3:00 PM' },
      { day: 'Sunday', status: 'Day off', startTime: '9:00 AM', endTime: '3:00 PM' }
    ]
  };

  timeOptions: string[] = [];
  isSubmitting = false;
  errorMessage: string = '';

  constructor(private employeeService: EmployeeService) {
    this.generateTimeOptions();
  }

  generateTimeOptions(): void {
    // Generate 12-hour format times with AM/PM
    for (let hour = 1; hour <= 12; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const ampm = hour < 12 ? 'AM' : 'PM';
        const displayHour = hour === 12 ? 12 : hour % 12;
        const time = `${displayHour}:${minute.toString().padStart(2, '0')} ${ampm}`;
        this.timeOptions.push(time);
      }
    }
    // Add 12:00 AM
    this.timeOptions.unshift('12:00 AM');
  }

  onClose(): void {
    this.closeModal.emit();
  }

  onModalClick(event: Event): void {
    event.stopPropagation();
  }

  onSave(): void {
    if (this.shiftForm.shift_name.trim() && !this.isSubmitting) {
      this.isSubmitting = true;
      this.errorMessage = ''; // Clear previous errors
      
      const apiData = this.transformDataForApi();
      
      this.employeeService.createShift(apiData).subscribe({
        next: (response: any) => {
          this.isSubmitting = false;
          if (response.status) {
            this.saveShift.emit({ ...this.shiftForm });
            this.resetForm();
            this.onClose();
          } else {
            this.errorMessage = response.message || 'Failed to create shift.';
          }
        },
        error: (error: any) => {
          this.isSubmitting = false;
          // Extract the actual error message from the API response
          if (error.error && error.error.message) {
            this.errorMessage = error.error.message;
          } else if (error.message) {
            this.errorMessage = error.message;
          } else {
            this.errorMessage = 'An error occurred while creating the shift.';
          }
          console.error('Error creating shift:', error);
        }
      });
    }
  }

  private transformDataForApi(): CreateShiftRequest {
    return {
      shift_name: this.shiftForm.shift_name,
      days: this.shiftForm.days.map(day => ({
        day_of_week: day.day,
        start_time: day.status === 'Working' ? this.convertTimeTo24Hour(day.startTime) : null,
        end_time: day.status === 'Working' ? this.convertTimeTo24Hour(day.endTime) : null,
        is_working: day.status === 'Working'
      }))
    };
  }

  private convertTimeTo24Hour(time12Hour: string): string {
    const [time, period] = time12Hour.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    
    if (period === 'PM' && hours !== 12) {
      hours += 12;
    } else if (period === 'AM' && hours === 12) {
      hours = 0;
    }
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  onCancel(): void {
    this.resetForm();
    this.onClose();
  }

  onDayStatusChange(dayIndex: number, status: 'Working' | 'Day off'): void {
    this.shiftForm.days[dayIndex].status = status;
  }

  onDayStartTimeChange(dayIndex: number, time: string): void {
    this.shiftForm.days[dayIndex].startTime = time;
  }

  onDayEndTimeChange(dayIndex: number, time: string): void {
    this.shiftForm.days[dayIndex].endTime = time;
  }

  private resetForm(): void {
    this.shiftForm = {
      shift_name: '',
      days: [
        { day: 'Monday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
        { day: 'Tuesday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
        { day: 'Wednesday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
        { day: 'Thursday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
        { day: 'Friday', status: 'Working', startTime: '9:00 AM', endTime: '3:00 PM' },
        { day: 'Saturday', status: 'Day off', startTime: '9:00 AM', endTime: '3:00 PM' },
        { day: 'Sunday', status: 'Day off', startTime: '9:00 AM', endTime: '3:00 PM' }
      ]
    };
  }
}
