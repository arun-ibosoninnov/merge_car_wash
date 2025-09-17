import { Component, EventEmitter, Output, Input, OnChanges, SimpleChanges, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { FormGroup } from '@angular/forms';
import { FormBuilder } from '@angular/forms';
import { ProfileService } from '../../services/profile.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-operating-hours',
  standalone: true,
  imports: [CommonModule, SelectModule, FormsModule],
  templateUrl: './operating-hours.component.html',
  styleUrls: ['./operating-hours.component.scss']
})
export class OperatingHoursComponent implements OnChanges, OnInit {
  @Input() locationDetails: any;
  @Input() locations: any[] = [];
  @Input() startEditable = false;
  times: string[] = [];
 
  isEditing = false;
  isFormModified = false;
  selectedLocation: any;

  @Output() cancelClicked = new EventEmitter<void>();
  days: { name: string; isOpen: boolean; openTime: string | null; closeTime: string | null; }[] = [];
  
  // Store original operating hours data for cancellation
  private originalDaysData: any[] = [];

  constructor(private profileService: ProfileService, private messageService: MessageService) {
    this.times = this.generateTimes();
  }

  ngOnInit(): void {
    if (this.startEditable) {
      this.onEdit();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['locationDetails'] && this.locationDetails && this.locationDetails.hours) {
      const daysOrder = ['sunday','monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',];
      
      this.days = daysOrder.map(dayName => {
        const hourData = this.locationDetails.hours.find((h: any) => h.day === dayName);
        if (hourData) {
          return {
            name: hourData.day,
            isOpen: !hourData.is_closed,
            openTime: hourData.is_closed ? null : this.formatTime(hourData.open_time),
            closeTime: hourData.is_closed ? null : this.formatTime(hourData.close_time)
          };
        }
        return {
          name: dayName,
          isOpen: false,
          openTime: null,
          closeTime: null
        };
      });

      // Store original data for potential restoration
      this.originalDaysData = JSON.parse(JSON.stringify(this.days));
    }
  }
  private formatTimeToHHMM(time: string | null): string | null {
    if (!time) return null;
    const date = new Date(`1970-01-01 ${time}`);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }


  private formatTime(time: string): string | null {
    if (!time) {
      return null;
    }
    const date = new Date(`1970-01-01 ${time}`);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  }

  onLocationChange(event: any) {
    this.selectedLocation = event.value;
  }

  applyHours() {
    if (this.selectedLocation && this.selectedLocation.id) {
      this.profileService.getLocationDetails(this.selectedLocation.id).subscribe({
        next: (response) => {
          const hours = response.data.hours;
          if (hours) {
            this.updateHours(hours);
          }
        },
        error: (err) => {
          console.error('Failed to get location details', err);
        }
      });
    }
  }

  updateHours(hours: any[]) {
    this.days.forEach(day => {
      const hourData = hours.find(h => h.day.toLowerCase() === day.name.toLowerCase());
      if (hourData) {
        day.isOpen = !hourData.is_closed;
        day.openTime = hourData.is_closed ? null : this.formatTime(hourData.open_time);
        day.closeTime = hourData.is_closed ? null : this.formatTime(hourData.close_time);
      }
    });
    if (this.isEditing) {
      this.checkIfFormModified();
    }
  }


  private generateTimes(): string[] {
    const times: string[] = [];
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 60; j += 30) {
        const date = new Date(2000, 0, 1, i, j);
        times.push(date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase());
      }
    }
    return times;
  }
  onEdit() {
    this.isEditing = true;
    this.isFormModified = false; // Reset modification tracking
    // Store current days data as backup before enabling editing
    this.originalDaysData = JSON.parse(JSON.stringify(this.days));
  }

  onSave() {
    if (!this.locationDetails) return;

    const updatedHours = this.days.map(day => ({
      day: day.name,
      open_time: this.formatTimeToHHMM(day.openTime),
      close_time: this.formatTimeToHHMM(day.closeTime),
      is_closed: !day.isOpen
    }));

    const payload = {
      ...this.locationDetails,
      hours: updatedHours
    };
    delete payload.id;
    delete payload.created_at;
    delete payload.updated_at;
    delete payload.status;
    delete payload.user_id;
    delete payload.shop_id;

    this.profileService.updateLocationDetails(this.locationDetails.id, payload).subscribe({
      next: () => {
        this.isEditing = false;
        this.isFormModified = false;
        // Update original data after successful save
        this.originalDaysData = JSON.parse(JSON.stringify(this.days));
        this.cancelClicked.emit();
        this.messageService.add({ severity: 'success', summary: 'Success', detail: ' Operating Hours updated successfully' });
      },
      error: (error) => {
        console.error('Error updating location details', error);
      }
    });
  }

  onCancel() {
    this.isEditing = false;
    this.isFormModified = false;
    // Restore original operating hours data
    this.days = JSON.parse(JSON.stringify(this.originalDaysData));
    this.selectedLocation = null; // Clear any selected location for copying hours
    this.cancelClicked.emit();
  }

  onToggleDay(day: any): void {
    if (!day.isOpen) {
      day.openTime = null;
      day.closeTime = null;
    } else {
      day.openTime = '8:00 am';
      day.closeTime = '6:00 pm';
    }
    if (this.isEditing) {
      this.checkIfFormModified();
    }
  }

  onTimeChange(): void {
    if (this.isEditing) {
      this.checkIfFormModified();
    }
  }

  private checkIfFormModified(): void {
    const currentData = JSON.stringify(this.days);
    const originalData = JSON.stringify(this.originalDaysData);
    this.isFormModified = currentData !== originalData;
  }
}
