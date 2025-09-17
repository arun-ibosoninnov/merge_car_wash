import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomDatePickerComponent, TimeSlot } from './custom-date-picker.component';

@Component({
  selector: 'app-example-usage',
  template: `
    <div class="example-container">
      <h2>Custom Date Picker Examples</h2>
      
      <form [formGroup]="exampleForm" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label>Basic Date Picker:</label>
          <app-custom-date-picker
            formControlName="basicDateTime"
            placeholder="Select date and time">
          </app-custom-date-picker>
        </div>

        <div class="form-group">
          <label>Custom Time Slots:</label>
          <app-custom-date-picker
            formControlName="customDateTime"
            [timeSlots]="customTimeSlots"
            placeholder="Select appointment time">
          </app-custom-date-picker>
        </div>

        <div class="form-group">
          <label>With Event Handlers:</label>
          <app-custom-date-picker
            formControlName="eventDateTime"
            (dateTimeChange)="onDateTimeChange($event)"
            (timeSlotChange)="onTimeSlotChange($event)"
            placeholder="Select with events">
          </app-custom-date-picker>
        </div>

        <div class="form-group">
          <label>Disabled:</label>
          <app-custom-date-picker
            formControlName="disabledDateTime"
            [disabled]="true"
            placeholder="Disabled picker">
          </app-custom-date-picker>
        </div>

        <button type="submit" [disabled]="!exampleForm.valid">Submit</button>
      </form>

      <div class="output">
        <h3>Form Values:</h3>
        <pre>{{ exampleForm.value | json }}</pre>
        
        <h3>Last Event:</h3>
        <p>DateTime Change: {{ lastDateTimeChange }}</p>
        <p>Time Slot Change: {{ lastTimeSlotChange }}</p>
      </div>
    </div>
  `,
  styles: [`
    .example-container {
      max-width: 600px;
      margin: 20px auto;
      padding: 20px;
      font-family: Inter, sans-serif;
    }

    .form-group {
      margin-bottom: 20px;
    }

    label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      color: #15172E;
    }

    button {
      background-color: #101223;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .output {
      margin-top: 30px;
      padding: 20px;
      background-color: #F8F8FC;
      border-radius: 6px;
    }

    pre {
      background-color: #FFFFFF;
      padding: 12px;
      border-radius: 4px;
      overflow-x: auto;
    }
  `],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CustomDatePickerComponent]
})
export class ExampleUsageComponent {
  exampleForm: FormGroup;
  lastDateTimeChange: string = '';
  lastTimeSlotChange: string = '';

  // Custom time slots for business hours
  customTimeSlots: TimeSlot[] = [
    { time: '09:00', displayTime: '09:00 AM', available: true },
    { time: '09:30', displayTime: '09:30 AM', available: true },
    { time: '10:00', displayTime: '10:00 AM', available: false },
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
    { time: '17:30', displayTime: '05:30 PM', available: true }
  ];

  constructor(private fb: FormBuilder) {
    this.exampleForm = this.fb.group({
      basicDateTime: [null, Validators.required],
      customDateTime: [null, Validators.required],
      eventDateTime: [null, Validators.required],
      disabledDateTime: [new Date()]
    });
  }

  onDateTimeChange(date: Date): void {
    this.lastDateTimeChange = date ? date.toLocaleString() : 'No date selected';
  }

  onTimeSlotChange(timeSlot: string): void {
    this.lastTimeSlotChange = timeSlot || 'No time selected';
  }

  onSubmit(): void {
    if (this.exampleForm.valid) {
      console.log('Form submitted:', this.exampleForm.value);
      alert('Form submitted! Check console for values.');
    }
  }
}
