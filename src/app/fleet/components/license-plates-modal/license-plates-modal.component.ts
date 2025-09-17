import { Component, EventEmitter, Output, signal, Input, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FleetService } from '../../services/fleet.service';

export interface LicensePlate {
  id: string;
  license_plate: string;
}

export interface LicensePlatesApiResponse {
  status: boolean;
  status_code: number;
  data: LicensePlate[];
}

@Component({
  selector: 'app-license-plates-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './license-plates-modal.component.html',
  styleUrls: ['./license-plates-modal.component.scss']
})
export class LicensePlatesModalComponent implements OnInit, AfterViewInit {
  @Input() fleetId: string = '';
  @Input() fleetName: string = '';
  @Input() csvPreviewData: {fleetName: string, licensePlates: string[]} | null = null;
  @Input() modalMode: 'preview' | 'view' | 'edit' = 'view'; // New input for modal mode
  @Output() close = new EventEmitter<void>();
  @Output() importLicensePlates = new EventEmitter<void>();
  @Output() editLicensePlate = new EventEmitter<{id: string, newValue: string}>();
  @Output() deleteLicensePlate = new EventEmitter<string>();

  // License plates data
  readonly licensePlates = signal<LicensePlate[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly editingPlateId = signal<string | null>(null);
  readonly editingValue = signal<string>('');
  readonly showDropdown = signal<boolean>(false);
  readonly dropdownPlateId = signal<string | null>(null);
  readonly updatingPlate = signal<boolean>(false);
  readonly updateError = signal<string | null>(null);
  readonly deletingPlates = signal<boolean>(false);
  readonly deleteError = signal<string | null>(null);
  
  // Selection mode state
  readonly isSelectionMode = signal<boolean>(false);
  readonly selectedPlates = signal<Set<string>>(new Set());

  @ViewChild('editInput', { static: false }) editInput!: ElementRef<HTMLInputElement>;

  constructor(private fleetService: FleetService) {}

  ngOnInit(): void {
    if (this.csvPreviewData) {
      // Show CSV preview data
      this.licensePlates.set(
        this.csvPreviewData.licensePlates.map((plate, index) => ({
          id: `preview-${index}`,
          license_plate: plate
        }))
      );
    } else if (this.fleetId) {
      this.loadLicensePlates();
    }
  }

  ngAfterViewInit(): void {
    // Focus the edit input when it becomes available
    if (this.editingPlateId() && this.editInput) {
      setTimeout(() => {
        this.editInput.nativeElement.focus();
        this.editInput.nativeElement.select();
      }, 0);
    }
  }

  loadLicensePlates(): void {
    this.loading.set(true);
    this.error.set(null);

    this.fleetService.getLicensePlates(this.fleetId).subscribe({
      next: (response: LicensePlatesApiResponse) => {
        if (response.status && response.data) {
          this.licensePlates.set(response.data);
        } else {
          this.error.set('Failed to load license plates');
        }
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading license plates:', error);
        this.error.set('An error occurred while loading license plates');
        this.loading.set(false);
      }
    });
  }

  onClose(): void {
    this.close.emit();
  }

  onImportLicensePlates(): void {
    this.importLicensePlates.emit();
  }

  onMarkComplete(licensePlateId: string): void {
    // TODO: Implement mark complete functionality
    console.log('Mark complete clicked for:', licensePlateId);
  }

  // Edit mode methods
  startEdit(plate: LicensePlate): void {
    this.editingPlateId.set(plate.id);
    this.editingValue.set(plate.license_plate);
    this.updateError.set(null); // Clear any previous error
    
    // Focus the input field after the view updates
    setTimeout(() => {
      if (this.editInput) {
        this.editInput.nativeElement.focus();
        this.editInput.nativeElement.select();
      }
    }, 0);
  }

  cancelEdit(): void {
    this.editingPlateId.set(null);
    this.editingValue.set('');
    this.updateError.set(null); // Clear any error when canceling
  }

  saveEdit(): void {
    const plateId = this.editingPlateId();
    const newValue = this.editingValue();
    
    if (plateId && newValue) {
      this.updatingPlate.set(true);
      this.updateError.set(null);
      
      // Call the API to update the license plate
      this.fleetService.updateLicensePlate(plateId, newValue).subscribe({
        next: (response) => {
          if (response.status) {
            // Update the local license plates data
            this.licensePlates.update(plates => 
              plates.map(plate => 
                plate.id === plateId 
                  ? { ...plate, license_plate: newValue }
                  : plate
              )
            );
            
            // Emit the edit event to parent component
            this.editLicensePlate.emit({ id: plateId, newValue });
            
            // Exit edit mode
            this.editingPlateId.set(null);
            this.editingValue.set('');
          } else {
            this.updateError.set(response.message || 'Failed to update license plate');
          }
          this.updatingPlate.set(false);
        },
        error: (error) => {
          console.error('Error updating license plate:', error);
          this.updateError.set('An error occurred while updating the license plate');
          this.updatingPlate.set(false);
        }
      });
    }
  }

  // Dropdown methods
  toggleDropdown(plateId: string, event: Event): void {
    event.stopPropagation();
    if (this.dropdownPlateId() === plateId) {
      this.showDropdown.set(false);
      this.dropdownPlateId.set(null);
    } else {
      this.showDropdown.set(true);
      this.dropdownPlateId.set(plateId);
    }
  }

  onSelect(plateId: string): void {
    console.log('Select clicked for:', plateId);
    this.isSelectionMode.set(true);
    this.deleteError.set(null); // Clear any previous delete error
    this.closeDropdown();
  }

  onEdit(plateId: string): void {
    const plate = this.licensePlates().find(p => p.id === plateId);
    if (plate) {
      this.startEdit(plate);
    }
    this.closeDropdown();
  }

  onDelete(plateId: string): void {
    this.deletingPlates.set(true);
    this.deleteError.set(null);

    this.fleetService.deleteLicensePlate(plateId).subscribe({
      next: (response) => {
        if (response.status) {
          // Remove deleted plate from local data
          this.licensePlates.update(plates => 
            plates.filter(plate => plate.id !== plateId)
          );
          
          // Emit delete event to parent component
          this.deleteLicensePlate.emit(plateId);
        } else {
          this.deleteError.set(response.message || 'Failed to delete license plate');
        }
        this.deletingPlates.set(false);
      },
      error: (error) => {
        console.error('Error deleting license plate:', error);
        this.deleteError.set('An error occurred while deleting license plate');
        this.deletingPlates.set(false);
      }
    });
    
    this.closeDropdown();
  }

  closeDropdown(): void {
    this.showDropdown.set(false);
    this.dropdownPlateId.set(null);
  }

  // Click outside to close dropdown
  onDocumentClick(): void {
    this.closeDropdown();
  }

  // Handle input change for edit mode
  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target) {
      this.editingValue.set(target.value);
    }
  }

  // Selection mode methods
  togglePlateSelection(plateId: string): void {
    this.selectedPlates.update(selected => {
      const newSelected = new Set(selected);
      if (newSelected.has(plateId)) {
        newSelected.delete(plateId);
      } else {
        newSelected.add(plateId);
      }
      return newSelected;
    });
  }

  isPlateSelected(plateId: string): boolean {
    return this.selectedPlates().has(plateId);
  }

  selectAllPlates(): void {
    const allPlateIds = this.licensePlates().map(plate => plate.id);
    this.selectedPlates.set(new Set(allPlateIds));
  }

  deselectAllPlates(): void {
    this.selectedPlates.set(new Set());
  }

  exitSelectionMode(): void {
    this.isSelectionMode.set(false);
    this.selectedPlates.set(new Set());
    this.deleteError.set(null); // Clear any delete error when exiting selection mode
  }

  getSelectedPlatesCount(): number {
    return this.selectedPlates().size;
  }

  onBulkAction(action: 'edit' | 'delete'): void {
    const selectedIds = Array.from(this.selectedPlates());
    console.log(`Bulk ${action} for plates:`, selectedIds);
    
    if (action === 'delete') {
      this.deleteSelectedPlates(selectedIds);
    }
    
    // Exit selection mode after action
    this.exitSelectionMode();
  }

  private deleteSelectedPlates(plateIds: string[]): void {
    if (plateIds.length === 0) {
      return;
    }

    this.deletingPlates.set(true);
    this.deleteError.set(null);

    this.fleetService.deleteLicensePlates(plateIds).subscribe({
      next: (response) => {
        if (response.status) {
          // Remove deleted plates from local data
          this.licensePlates.update(plates => 
            plates.filter(plate => !plateIds.includes(plate.id))
          );
          
          // Emit delete events to parent component
          plateIds.forEach(plateId => {
            this.deleteLicensePlate.emit(plateId);
          });
          
          // Clear selection
          this.selectedPlates.set(new Set());
        } else {
          this.deleteError.set(response.message || 'Failed to delete license plates');
        }
        this.deletingPlates.set(false);
      },
      error: (error) => {
        console.error('Error deleting license plates:', error);
        this.deleteError.set('An error occurred while deleting license plates');
        this.deletingPlates.set(false);
      }
    });
  }
}
