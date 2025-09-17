import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { Appointment } from '../../models/appointment.model';

@Component({
  selector: 'app-reschedule-appointment-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule
  ],
  templateUrl: './reschedule-appointment-modal.component.html',
  styleUrls: ['./reschedule-appointment-modal.component.scss']
})
export class RescheduleAppointmentModalComponent implements OnInit, OnChanges {
  @Input() isVisible: boolean = false;
  @Input() appointment: Appointment | null = null;
  @Input() droppedDate: Date | null = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() updateAppointment = new EventEmitter<{appointmentId: string, payload: any}>();

  selectedDateTime: Date | null = null;
  loading: boolean = false;
  
  // Off-days modal properties
  showOffDaysModal: boolean = false;
  pendingUpdate: boolean = false;

  // Calendar properties
  weekDays: string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  calendarDays: any[] = [];
  currentMonth: Date = new Date();
  selectedDate: Date | null = null;
  selectedTime: string = '';

  // Time slots for the date picker
  timeSlots = [
    { time: '00:00', displayTime: '12:00 AM', available: true },
    { time: '00:30', displayTime: '12:30 AM', available: true },
    { time: '01:00', displayTime: '01:00 AM', available: true },
    { time: '01:30', displayTime: '01:30 AM', available: true },
    { time: '02:00', displayTime: '02:00 AM', available: true },
    { time: '02:30', displayTime: '02:30 AM', available: true },
    { time: '03:00', displayTime: '03:00 AM', available: true },
    { time: '03:30', displayTime: '03:30 AM', available: true },
    { time: '04:00', displayTime: '04:00 AM', available: true },
    { time: '04:30', displayTime: '04:30 AM', available: true },
    { time: '05:00', displayTime: '05:00 AM', available: true },
    { time: '05:30', displayTime: '05:30 AM', available: true },
    { time: '06:00', displayTime: '06:00 AM', available: true },
    { time: '06:30', displayTime: '06:30 AM', available: true },
    { time: '07:00', displayTime: '07:00 AM', available: true },
    { time: '07:30', displayTime: '07:30 AM', available: true },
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
    { time: '18:30', displayTime: '06:30 PM', available: true },
    { time: '19:00', displayTime: '07:00 PM', available: true },
    { time: '19:30', displayTime: '07:30 PM', available: true },
    { time: '20:00', displayTime: '08:00 PM', available: true },
    { time: '20:30', displayTime: '08:30 PM', available: true },
    { time: '21:00', displayTime: '09:00 PM', available: true },
    { time: '21:30', displayTime: '09:30 PM', available: true },
    { time: '22:00', displayTime: '10:00 PM', available: true },
    { time: '22:30', displayTime: '10:30 PM', available: true },
    { time: '23:00', displayTime: '11:00 PM', available: true },
    { time: '23:30', displayTime: '11:30 PM', available: true }
  ];

  constructor() {}

  ngOnInit(): void {
    this.generateCalendarDays();
    this.handleDroppedDate();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['droppedDate'] && changes['droppedDate'].currentValue) {
      this.handleDroppedDate();
    }
  }

  // Check if a date is on a weekend (Saturday or Sunday)
  isOffDay(date: Date): boolean {
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6; // 0 = Sunday, 6 = Saturday
  }

  // Calendar methods
  generateCalendarDays(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    this.calendarDays = [];
    
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      
      this.calendarDays.push({
        date: date,
        dayNumber: date.getDate(),
        isCurrentMonth: date.getMonth() === month,
        isOffDay: this.isOffDay(date)
      });
    }
  }

  getCurrentMonthYear(): string {
    return this.currentMonth.toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    });
  }

  previousMonth(): void {
    this.currentMonth.setMonth(this.currentMonth.getMonth() - 1);
    this.generateCalendarDays();
  }

  nextMonth(): void {
    this.currentMonth.setMonth(this.currentMonth.getMonth() + 1);
    this.generateCalendarDays();
  }

  isSelectedDate(date: Date): boolean {
    if (!this.selectedDate) return false;
    return date.toDateString() === this.selectedDate.toDateString();
  }

  isToday(date: Date): boolean {
    return date.toDateString() === new Date().toDateString();
  }

  onDateSelect(date: Date): void {
    this.selectedDate = date;
    this.updateSelectedDateTime();
  }

  isTimeSlotSelected(slot: any): boolean {
    return this.selectedTime === slot.time;
  }

  onTimeSelect(slot: any): void {
    if (slot.available) {
      this.selectedTime = slot.time;
      this.updateSelectedDateTime();
    }
  }

  private updateSelectedDateTime(): void {
    if (this.selectedDate && this.selectedTime) {
      const [hours, minutes] = this.selectedTime.split(':').map(Number);
      const dateTime = new Date(this.selectedDate);
      dateTime.setHours(hours, minutes, 0, 0);
      
      this.selectedDateTime = dateTime;
      this.onDateTimeChange(dateTime);
    }
  }

  onClose(): void {
    this.loading = false;
    this.selectedDateTime = null;
    this.selectedDate = null;
    this.selectedTime = '';
    this.showOffDaysModal = false;
    this.pendingUpdate = false;
    this.closeModal.emit();
  }

  onUpdate(): void {
    if (!this.selectedDateTime || !this.appointment) {
      console.warn('No date/time selected or appointment is null');
      return;
    }

    // Check if the selected date is on an off day
    if (this.isOffDay(this.selectedDateTime)) {
      this.showOffDaysModal = true;
      this.pendingUpdate = true;
      return;
    }

    // If not an off day, proceed with the update
    this.proceedWithUpdate();
  }

  // Handle off-days modal actions
  onChooseAnotherDay(): void {
    this.showOffDaysModal = false;
    this.pendingUpdate = false;
    // Keep the modal open for user to select another date
  }

  onProceedAnyway(): void {
    this.showOffDaysModal = false;
    this.proceedWithUpdate();
  }

  // Close the off-days modal
  onCloseOffDaysModal(): void {
    this.showOffDaysModal = false;
    this.pendingUpdate = false;
  }

  // Proceed with the actual update
  private proceedWithUpdate(): void {
    if (!this.selectedDateTime || !this.appointment) {
      console.warn('No date/time selected or appointment is null');
      return;
    }

    this.loading = true;

    // Format the date time to ISO string
    const appointmentTime = this.selectedDateTime.toISOString();

    // Create the payload as specified in the requirements
    const payload = {
      appointment_status: "confirmed",
      employee_id: this.appointment.employee_id,
      customer_id: this.appointment.customer_id,
      vehicle_id: "815536a5-3a75-4bf4-9943-22ca1db8e36a", // Default vehicle ID as per requirements
      package_id: this.appointment.package_id,
      location_id: this.appointment.location_id,
      appointment_time: appointmentTime,
      source: "web",
      duration: "10 minutes"
    };

    console.log('📅 Rescheduling appointment with payload:', payload);

    this.updateAppointment.emit({
      appointmentId: this.appointment.id,
      payload: payload
    });
  }

  onDateTimeChange(dateTime: Date): void {
    this.selectedDateTime = dateTime;
  }

  // Handle dropped date from drag and drop
  private handleDroppedDate(): void {
    if (this.droppedDate) {
      // Set the selected date to the dropped date
      this.selectedDate = new Date(this.droppedDate);
      
      // Update the current month to show the dropped date
      this.currentMonth = new Date(this.droppedDate.getFullYear(), this.droppedDate.getMonth(), 1);
      this.generateCalendarDays();
      
      // Set the time to the original appointment time if available
      if (this.appointment) {
        const originalTime = new Date(this.appointment.appointment_time);
        const timeString = `${originalTime.getHours().toString().padStart(2, '0')}:${originalTime.getMinutes().toString().padStart(2, '0')}`;
        this.selectedTime = timeString;
      }
      
      // Update the selected date time
      this.updateSelectedDateTime();
      
      console.log('Handled dropped date:', this.droppedDate);
    }
  }

  // Prevent modal close when clicking inside the modal content
  onModalContentClick(event: Event): void {
    event.stopPropagation();
  }

  // Get formatted appointment duration
  getAppointmentDuration(): string {
    if (!this.appointment || !this.appointment.duration) {
      return '2 hours'; // Default fallback
    }

    const { hours, minutes } = this.appointment.duration;
    
    if (hours && minutes) {
      if (hours === 1 && minutes === 0) {
        return '1 hour';
      } else if (hours === 1) {
        return `1 hour ${minutes} minutes`;
      } else if (minutes === 0) {
        return `${hours} hours`;
      } else {
        return `${hours} hours ${minutes} minutes`;
      }
    } else if (hours) {
      if (hours === 1) {
        return '1 hour';
      } else {
        return `${hours} hours`;
      }
    } else if (minutes) {
      if (minutes === 1) {
        return '1 minute';
      } else {
        return `${minutes} minutes`;
      }
    }
    
    return '2 hours'; // Default fallback
  }
}
