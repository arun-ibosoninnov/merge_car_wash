import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule, FormArray } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { Day, Location, Time } from './data';
import { Country, COUNTRIES } from '../../services/countries';
import { ApiService } from '../../services/api.service';
import { ProfileService } from '../../services/profile.service';
import { MessageService } from 'primeng/api';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { usaZipCodeValidator } from '../../shared/validators/zipcode.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';
import { standardNameValidator } from '../../shared/validators/name.validator';
import { cityStateValidator } from '../../shared/validators/location.validator';

@Component({
  selector: 'app-location-details-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SelectModule, FormsModule],
  templateUrl: './location-details-modal.component.html',
  styleUrls: ['./location-details-modal.component.scss']
})
export class LocationDetailsModalComponent implements OnChanges {
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();
  @Input() locations: Location[] = [];

  activeTab: string = 'Address';
  form: FormGroup;
  times: Time[] = [];
  days: Day[] = [];
  countries: Country[] = COUNTRIES;
  selectedLocation: any;
  hoursApplied: boolean = false;
  
  constructor(private fb: FormBuilder, private apiService: ApiService, private profileService: ProfileService, private messageService: MessageService) {
    this.times = this.generateTimes();
    this.initializeDays();

    this.form = this.fb.group({
      address: this.fb.group({
        branch: ['', [Validators.required, standardNameValidator()]],
        street_address: ['', Validators.required],
        city: ['', [Validators.required, cityStateValidator()]],
        state: ['', [Validators.required, cityStateValidator()]],
        country: ['', Validators.required],
        zip_code: ['', [Validators.required, usaZipCodeValidator()]]
      }),
      contactDetails: this.fb.group({
        email: ['', [Validators.required, strictEmailValidator()]],
        contact: ['', [Validators.required, usaPhoneValidator()]]
      }),
      operatingHours: this.fb.array(this.days.map(day => this.createDayGroup(day)))
    });
  }

  get addressForm(): FormGroup {
    return this.form.get('address') as FormGroup;
  }

  get contactDetailsForm(): FormGroup {
    return this.form.get('contactDetails') as FormGroup;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['locations'] && changes['locations'].currentValue) {
      this.locations = changes['locations'].currentValue;
    }
  }

  initializeDays() {
    const daysOrder = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',];
    this.days = daysOrder.map(dayName => ({
      name: dayName,
      isOpen: true,
      openTime: '08:00',
      closeTime: '18:00'
    }));
  }

  createDayGroup(day: Day): FormGroup {
    return this.fb.group({
      name: [day.name],
      isOpen: [day.isOpen],
      openTime: [day.openTime],
      closeTime: [day.closeTime]
    });
  }

  generateTimes(): Time[] {
    const times: Time[] = [];
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 60; j += 30) {
        const hour = i.toString().padStart(2, '0');
        const minute = j.toString().padStart(2, '0');
        const timeValue = `${hour}:${minute}`;
        times.push({ label: this.formatTimeLabel(timeValue), value: timeValue });
      }
    }
    return times;
  }

  formatTimeLabel(time: string): string {
    const [hour, minute] = time.split(':');
    const h = parseInt(hour, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const formattedHour = h % 12 || 12;
    return `${formattedHour}:${minute} ${ampm}`;
  }

  setTab(tab: string) {
    // Allow navigation to previous tabs always, or to next tab only if current tab is valid
    const tabOrder = ['Address', 'Contact Details', 'Operating Hours'];
    const currentIndex = tabOrder.indexOf(this.activeTab);
    const targetIndex = tabOrder.indexOf(tab);
    
    // Allow backward navigation (going to previous tabs) always
    // Allow forward navigation only if current tab is valid
    if (targetIndex < currentIndex || this.isTabValid(this.activeTab)) {
      this.activeTab = tab;
    }
  }

  isTabValid(tab: string): boolean {
    switch (tab) {
      case 'Address':
        return this.form.get('address')?.valid ?? false;
      case 'Contact Details':
        return this.form.get('contactDetails')?.valid ?? false;
      default:
        return true;
    }
  }

  onToggleDay(day: Day, dayIndex: number) {
    day.isOpen = !day.isOpen;
    const operatingHours = this.form.get('operatingHours') as FormArray;
    const dayControl = operatingHours.at(dayIndex) as FormGroup;
    
    if (!day.isOpen) {
      day.openTime = null;
      day.closeTime = null;
      // Clear the form control values when day is closed
      dayControl.patchValue({
        isOpen: false,
        openTime: null,
        closeTime: null
      });
    } else {
      day.openTime = '08:00';
      day.closeTime = '18:00';
      // Set default values when day is opened
      dayControl.patchValue({
        isOpen: true,
        openTime: '08:00',
        closeTime: '18:00'
      });
    }
    this.updateOperatingHoursValidation();
  }

  updateOperatingHoursValidation() {
    // This can be expanded if specific cross-field validation is needed for operating hours
  }

  onLocationChange(event: any) {
    this.selectedLocation = event.value;
    this.hoursApplied = false; // Reset applied state when location changes
  }

  applyHours() {
    if (this.selectedLocation && this.selectedLocation.id) {
      this.profileService.getLocationDetails(this.selectedLocation.id).subscribe({
        next: (response) => {
          const hours = response.data.hours;
          if (hours) {
            this.updateFormHours(hours);
            this.hoursApplied = true; // Set applied state to true after successful application
          }
        },
        error: (err) => {
          console.error('Failed to get location details', err);
        }
      });
    }
  }

  updateFormHours(hours: any[]) {
    const operatingHours = this.form.get('operatingHours') as FormArray;
    hours.forEach(hour => {
      const dayControl = operatingHours.controls.find(control => control.get('name')?.value.toLowerCase() === hour.day.toLowerCase());
      if (dayControl) {
        // Update both form control and local day object
        const dayIndex = operatingHours.controls.indexOf(dayControl);
        const day = this.days[dayIndex];
        
        if (hour.is_closed) {
          day.isOpen = false;
          day.openTime = null;
          day.closeTime = null;
          dayControl.patchValue({
            isOpen: false,
            openTime: null,
            closeTime: null,
          });
        } else {
          day.isOpen = true;
          day.openTime = hour.open_time;
          day.closeTime = hour.close_time;
          dayControl.patchValue({
            isOpen: true,
            openTime: hour.open_time,
            closeTime: hour.close_time,
          });
        }
      }
    });
  }

  closeModal() {
    this.close.emit();
  }

  isNextButtonDisabled(): boolean {
    switch (this.activeTab) {
      case 'Address':
        return !this.form.get('address')?.valid;
      case 'Contact Details':
        return !this.form.get('contactDetails')?.valid;
      default:
        return false;
    }
  }
  
  nextTab() {
    if (this.activeTab === 'Address' && this.form.get('address')?.valid) {
      this.activeTab = 'Contact Details';
    } else if (this.activeTab === 'Contact Details' && this.form.get('contactDetails')?.valid) {
      this.activeTab = 'Operating Hours';
    }
  }

  saveLocation() {
    if (this.form.valid) {
      const address = this.form.get('address')?.value;
      const contact = this.form.get('contactDetails')?.value;
      const hoursRaw = this.form.get('operatingHours')?.value;

      const payload = {
        branch: address.branch,
        street_address: address.street_address,
        city: address.city,
        state: address.state,
        country: address.country,
        zip_code: address.zip_code,
        email: contact.email,
        contact: contact.contact,
        hours: hoursRaw.map((day: any) => ({
          day: day.name,
          open_time: day.isOpen ? this.formatTimeLabel(day.openTime) : undefined,
          close_time: day.isOpen ? this.formatTimeLabel(day.closeTime) : undefined,
          is_closed: !day.isOpen
        }))
      };

      this.apiService.post('location/add-location', payload).subscribe({
        next: (response) => {
          this.save.emit(response);
          this.closeModal();
          this.messageService.add({severity:'success', summary:'Location added!', detail:"New location added- '"+address.branch+"'"});
          // Reload locations to update all components
          this.profileService.loadLocations();
        },
        error: (err) => {
          console.error('Failed to add location', err);
          this.messageService.add({severity:'error', summary:'Error', detail:err.error.message});
          // Handle error appropriately
        }
      });
    }
  }
  backTab() {
    if (this.activeTab === 'Operating Hours') {
      this.activeTab = 'Contact Details';
    } else if (this.activeTab === 'Contact Details') {
      this.activeTab = 'Address';
    }
  }
}
