import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CheckboxModule } from 'primeng/checkbox';
import { SelectModule } from 'primeng/select';
import { PackageService } from '../../services/package.service';
import { ProfileService } from '../../services/profile.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-add-package-modal',
  standalone: true,
  imports: [
    CommonModule,
    RadioButtonModule,
    CheckboxModule,
    SelectModule,
    ReactiveFormsModule
  ],
  templateUrl: './add-package-modal.component.html',
  styleUrls: ['./add-package-modal.component.scss']
})
export class AddPackageModalComponent implements OnInit {
  @Input() packageData: any = null;
  @Output() close = new EventEmitter<void>();

  packageForm: FormGroup;
  locations: any[] = [];
  features: any[] = [];
  submitted = false; // Add submitted flag
  hasFormChanges = false; // Track if form has changes
  showAllFeatures = false; // Track whether to show all features or just first 10
  searchTerm = ''; // Track search input for filtering features
  vehicleCountOptions = [
    { label: '2', value: 2 },
    { label: '3', value: 3 },
    { label: '4', value: 4 },
    { label: '5', value: 5 }
  ];
  washCountPeriodOptions = [
    { label: 'Per month', value: 'per_month' },
    { label: 'Unlimited', value: 'unlimited' }
  ];
    
  constructor(
    private fb: FormBuilder,
    private packageService: PackageService,
    private profileService: ProfileService,
    private messageService: MessageService
  ) {
    this.packageForm = this.fb.group({
      package_name: ['', Validators.required],
      package_status: [true],
      package_type: ['car_wash', Validators.required],
      wash_types: [['single_wash'], Validators.required],
      single_list_price: [''],
      single_strikeoff_price: [''],
      monthly_list_price: [''],
      monthly_strikeoff_price: [''],
      wash_count_period: ['per_month'],
      wash_count_frequency: [3],
      family_plan: ['no', Validators.required],
      family_vehicles_count: [2],
      family_discount: [null],
      locations: [[], Validators.required],
      features: [[], Validators.required],
      license_plate_needed: ['no', Validators.required],
      theme_color: ['theme-1']
    });
  }

  ngOnInit(): void {
    this.profileService.locations$.subscribe(locations => {
      this.locations = locations;
      if (this.packageData) {
        // Prepare the patch data
        const patchData: any = {
          ...this.packageData,
          package_status: this.packageData.package_status,
          family_plan: this.packageData.family_plan ? 'yes' : 'no',
          license_plate_needed: this.packageData.license_plate_needed ? 'yes' : 'no',
          locations: this.packageData.locations?.map((l: any) => this.locations.find(loc => loc.id === l.id)).filter((l:any) => l) || [],
          features: this.packageData.features?.map((f: any) => this.features.find(feat => feat.name === f)).filter((f:any) => f) || [],
          package_type: this.packageData.type
        };

        // Map old detailing field names to new single field names for backwards compatibility
        if (this.packageData.package_type === 'detailing') {
          if (this.packageData.detailing_list_price !== undefined) {
            patchData.single_list_price = this.packageData.detailing_list_price;
          }
          if (this.packageData.detailing_strikeoff_price !== undefined) {
            patchData.single_strikeoff_price = this.packageData.detailing_strikeoff_price;
          }
        }

        this.packageForm.patchValue(patchData);
      }
    });
    
    // Initialize locations load
    this.profileService.loadLocations();

    this.features = [
        { name: 'Exterior wash', value: 'exterior_wash' },
        { name: 'Wheel cleaning', value: 'wheel_cleaning' },
        { name: 'Spot Free rinse', value: 'spot_free_rinse' },
        { name: 'Rain repellant', value: 'rain_repellant' },
        { name: 'Vacuuming Floor, seats, floor mats', value: 'vacuuming_floor_seats_mats' },
        { name: 'Interior Window cleaning', value: 'interior_window_cleaning' },
        { name: 'Light dusting', value: 'light_dusting' },
        { name: 'Carpet & Upholstery Shampooing', value: 'carpet_upholstery_shampooing' },
        { name: 'Steam Cleaning', value: 'steam_cleaning' },
        { name: 'Leather Cleaning & Conditioning', value: 'leather_cleaning_conditioning' },
        { name: 'Headliner Cleaning', value: 'headliner_cleaning' },
        { name: 'Odor Elimination', value: 'odor_elimination' },
        { name: 'Interior Protectant', value: 'interior_protectant' },
        { name: 'Paint Correction', value: 'paint_correction' },
        { name: 'Clay Bar Treatment', value: 'clay_bar_treatment' },
        { name: 'Professional Ceramic Coating', value: 'professional_ceramic_coating' },
        { name: 'Headlight Restoration', value: 'headlight_restoration' },
        { name: 'Engine Bay Cleaning', value: 'engine_bay_cleaning' },
        { name: 'Trim Restoration', value: 'trim_restoration' },
        { name: 'Touchless Wash', value: 'touchless_wash' },
        { name: 'Soft-Touch / Friction Wash', value: 'soft_touch_friction_wash' },
        { name: 'Full-Service / Hand Wash', value: 'full_service_hand_wash' },
        { name: 'Self-Service Bays', value: 'self_service_bays' },
        { name: 'In-Bay Automatic (IBA)', value: 'in_bay_automatic_iba' },
        { name: 'Bug Prep/Bug Buster', value: 'bug_prep_bug_buster' },
        { name: 'Foam Cannon / Foam Wall', value: 'foam_cannon_foam_wall' },
        { name: 'Underbody/Chassis Wash', value: 'underbody_chassis_wash' },
        { name: 'Clear Coat Protectant', value: 'clear_coat_protectant' },
        { name: 'Spray Wax / Hot Wax', value: 'spray_wax_hot_wax' },
        { name: 'Tri-Color Foam Polish', value: 'tri_color_foam_polish' },
        { name: 'Ceramic Sealants / Ceramic Wax', value: 'ceramic_sealants_ceramic_wax' },
        { name: 'Graphene Coatings', value: 'graphene_coatings' },
        { name: 'Rain Repellent Glass Treatment', value: 'rain_repellent_glass_treatment' },
        { name: 'Hand/Towel Dry', value: 'hand_towel_dry' },
        { name: 'Door jamb cleaning', value: 'door_jamb_cleaning' },
        { name: 'Fragrance spray', value: 'fragrance_spray' },
        { name: 'Pet hair removal', value: 'pet_hair_removal' },
        { name: 'Leather conditioning', value: 'leather_conditioning' }
    ];

    // Package type validation
    this.packageForm.get('package_type')?.valueChanges.subscribe(value => {
      const washTypes = this.packageForm.get('wash_types');
      const familyPlan = this.packageForm.get('family_plan');
      const singleListPrice = this.packageForm.get('single_list_price');
      const monthlyListPrice = this.packageForm.get('monthly_list_price');

      if (value === 'car_wash') {
        washTypes?.setValidators(Validators.required);
        familyPlan?.setValidators(Validators.required);
        // Clear single list price validation - it will be set by wash type selection
        singleListPrice?.clearValidators();
      } else if (value === 'detailing') {
        washTypes?.clearValidators();
        familyPlan?.clearValidators();
        // For detailing, use single_list_price as the main price field
        singleListPrice?.setValidators(Validators.required);
        // Clear monthly price validations when detailing is selected
        monthlyListPrice?.clearValidators();
        washTypes?.setValue([]);
        familyPlan?.setValue('no');
        monthlyListPrice?.setValue('');
      }
      
      washTypes?.updateValueAndValidity();
      familyPlan?.updateValueAndValidity();
      singleListPrice?.updateValueAndValidity();
      monthlyListPrice?.updateValueAndValidity();
    });

    this.packageForm.get('wash_types')?.valueChanges.subscribe(value => {
      // Only apply wash type validations if this is a car wash package
      const packageType = this.packageForm.get('package_type')?.value;
      if (packageType === 'car_wash') {
        // Handle single wash validation
        const singleListPrice = this.packageForm.get('single_list_price');
        if (value.includes('single_wash')) {
          singleListPrice?.setValidators(Validators.required);
        } else {
          singleListPrice?.clearValidators();
        }
        singleListPrice?.updateValueAndValidity();

        // Handle monthly membership validation
        const monthlyListPrice = this.packageForm.get('monthly_list_price');
        if (value.includes('monthly_membership')) {
          monthlyListPrice?.setValidators(Validators.required);
        } else {
          monthlyListPrice?.clearValidators();
        }
        monthlyListPrice?.updateValueAndValidity();
      }
    });

    this.packageForm.get('family_plan')?.valueChanges.subscribe(value => {
      const packageType = this.packageForm.get('package_type')?.value;
      const familyVehiclesCount = this.packageForm.get('family_vehicles_count');
      const familyDiscount = this.packageForm.get('family_discount');

      // Only apply family plan validations if this is a car wash package
      if (packageType === 'car_wash' && value === 'yes') {
        familyVehiclesCount?.setValidators([Validators.required, Validators.min(1)]);
        familyDiscount?.setValidators([Validators.required, Validators.min(0)]);
      } else {
        familyVehiclesCount?.clearValidators();
        familyDiscount?.clearValidators();
        familyVehiclesCount?.setValue(2);
        familyDiscount?.setValue(null);
      }
      familyVehiclesCount?.updateValueAndValidity();
      familyDiscount?.updateValueAndValidity();
    });

    // Trigger initial validation for package type and wash types
    this.packageForm.get('package_type')?.updateValueAndValidity();
    this.packageForm.get('wash_types')?.updateValueAndValidity();
    const initialWashTypes = this.packageForm.get('wash_types')?.value;
    if (initialWashTypes?.includes('single_wash')) {
      this.packageForm.get('single_list_price')?.setValidators(Validators.required);
      this.packageForm.get('single_list_price')?.updateValueAndValidity();
    }

    // Track form changes
    this.packageForm.valueChanges.subscribe(() => {
      this.hasFormChanges = this.packageForm.dirty;
    });
  }

  isCarWashPackage(): boolean {
    return this.packageForm.get('package_type')?.value === 'car_wash';
  }

  isDetailingPackage(): boolean {
    return this.packageForm.get('package_type')?.value === 'detailing';
  }

  isSingleWashSelected(): boolean {
    return this.isCarWashPackage() && this.packageForm.get('wash_types')?.value.includes('single_wash');
  }

  isMonthlyMembershipSelected(): boolean {
    return this.isCarWashPackage() && this.packageForm.get('wash_types')?.value.includes('monthly_membership');
  }

  isFamilyPlanSelected(): boolean {
    return this.isCarWashPackage() && this.packageForm.get('family_plan')?.value === 'yes';
  }

  isWashCountPeriodUnlimited(): boolean {
    return this.packageForm.get('wash_count_period')?.value === 'unlimited';
  }

  getFilteredFeatures(): any[] {
    if (!this.searchTerm.trim()) {
      return this.features;
    }
    return this.features.filter(feature => 
      feature.name.toLowerCase().includes(this.searchTerm.toLowerCase())
    );
  }

  getVisibleFeatures(): any[] {
    const filteredFeatures = this.getFilteredFeatures();
    return this.showAllFeatures ? filteredFeatures : filteredFeatures.slice(0, 10);
  }

  toggleShowAllFeatures(): void {
    this.showAllFeatures = !this.showAllFeatures;
  }

  shouldShowToggleButton(): boolean {
    const filteredFeatures = this.getFilteredFeatures();
    return filteredFeatures.length > 10;
  }

  onSearchFeatures(event: any): void {
    this.searchTerm = event.target.value;
    // Reset to show limited view when searching
    if (this.searchTerm.trim()) {
      this.showAllFeatures = false;
    }
  }

  getFilteredCount(): number {
    return this.getFilteredFeatures().length;
  }

  closeModal() {
    this.submitted = false; // Reset submitted flag when modal closes
    this.hasFormChanges = false; // Reset form changes flag when modal closes
    this.showAllFeatures = false; // Reset features visibility when modal closes
    this.searchTerm = ''; // Reset search term when modal closes
    this.close.emit();
  }

  clearForm() {
    this.submitted = false; // Reset submitted flag when form is cleared
    this.hasFormChanges = false; // Reset form changes flag
    this.showAllFeatures = false; // Reset features visibility when form is cleared
    this.searchTerm = ''; // Reset search term when form is cleared
    this.packageForm.reset();
    // Reset to default values
    this.packageForm.patchValue({
      package_status: true,
      package_type: 'car_wash',
      wash_types: ['single_wash'],
      wash_count_period: 'per_month',
      wash_count_frequency: 3,
      family_plan: 'no',
      family_vehicles_count: 2,
      license_plate_needed: 'no',
      theme_color: 'theme-1'
    });
    // Mark form as pristine after setting default values
    this.packageForm.markAsPristine();
  }

  savePackage() {
    this.submitted = true; // Set submitted flag to true
    if (this.packageForm.valid) {
      const formValue = this.packageForm.value;
      const isUpdate = this.packageData && !this.packageData.isDuplicate;

      const payload: any = {
        ...formValue,
        family_plan: formValue.family_plan === 'yes',
        license_plate_needed: formValue.license_plate_needed === 'yes',
        locations: formValue.locations.map((loc: any) => loc.id),
        features: formValue.features.map((feat: any) => feat.name),
        single_list_price: formValue.single_list_price ? parseFloat(formValue.single_list_price) : null,
        single_strikeoff_price: formValue.single_strikeoff_price ? parseFloat(formValue.single_strikeoff_price) : null,
        monthly_list_price: formValue.monthly_list_price ? parseFloat(formValue.monthly_list_price) : null,
        monthly_strikeoff_price: formValue.monthly_strikeoff_price ? parseFloat(formValue.monthly_strikeoff_price) : null,
        wash_count_frequency: formValue.wash_count_frequency ? parseInt(formValue.wash_count_frequency, 10) : null,
        family_vehicles_count: formValue.family_vehicles_count ? parseInt(formValue.family_vehicles_count, 10) : null,
        family_discount: formValue.family_discount ? parseFloat(formValue.family_discount.replace('%', '')) : null,
        type: formValue.package_type
      };

      // Only include package_type when adding, not when updating
      if (!isUpdate) {
        payload.type = formValue.package_type;
      } else {
        // Remove package_type from payload when updating
        delete payload.package_type;
      }

      // Add type-specific pricing
      if (formValue.package_type === 'detailing') {
        // For detailing, use single_list_price and single_strikeoff_price as main prices
        // payload.list_price = formValue.single_list_price ? parseFloat(formValue.single_list_price) : null;
        // payload.strikeoff_price = formValue.single_strikeoff_price ? parseFloat(formValue.single_strikeoff_price) : null;
      } else if (formValue.package_type === 'car_wash') {
        // For car wash, use single wash prices as main prices if single wash is selected
        if (formValue.wash_types.includes('single_wash')) {
          // payload.list_price = formValue.single_list_price ? parseFloat(formValue.single_list_price) : null;
          // payload.strikeoff_price = formValue.single_strikeoff_price ? parseFloat(formValue.single_strikeoff_price) : null;
        }
      }

      for (const key in payload) {
        if (payload[key] === null) {
          delete payload[key];
        }
      }

      if (this.packageData && !this.packageData.isDuplicate) {
        this.packageService.updatePackage(this.packageData.id, payload).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Package details updated!', detail: '“' + this.packageForm.get('package_name')?.value + '” package has been updated successfully.' });
            this.packageService.loadPackages();
            this.closeModal();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error.message || 'An error occurred' });
          }
        });
      } else {
        this.packageService.addPackage(payload).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'New package added!', detail: '“' + this.packageForm.get('package_name')?.value + '” package has been added successfully.' });
            this.packageService.loadPackages();
            this.closeModal();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error.message || 'An error occurred' });
          }
        });
      }
    } else {
      // Mark all fields as touched to show validation errors
      
      this.markFormGroupTouched(this.packageForm);
      this.messageService.add({ 
        severity: 'error', 
        summary: 'Validation Error', 
        detail: 'Please fill in all required fields correctly' 
      });
    }
  }

  /**
   * Marks all fields in a FormGroup as touched to trigger validation display
   */
  private markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }


}
