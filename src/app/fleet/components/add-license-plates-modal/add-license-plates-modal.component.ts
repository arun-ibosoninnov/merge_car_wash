import { Component, EventEmitter, Output, signal, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FleetService } from '../../services/fleet.service';

export interface LicensePlateImportResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    insertedPlates: string[];
    skipped: string[];
  };
}

@Component({
  selector: 'app-add-license-plates-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './add-license-plates-modal.component.html',
  styleUrls: ['./add-license-plates-modal.component.scss']
})
export class AddLicensePlatesModalComponent implements OnInit {
  @Input() fleetId: string = '';
  @Input() fleetName: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<LicensePlateImportResponse>();
  @Output() viewFile = new EventEmitter<{fleetName: string, licensePlates: string[]}>();

  // File upload state
  readonly selectedFile = signal<File | null>(null);
  readonly isUploading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly isDragOver = signal<boolean>(false);

  // File validation
  readonly isValidFile = signal<boolean>(false);

  constructor(private fleetService: FleetService) {}

  ngOnInit(): void {
    // Component initialization
  }

  onClose(): void {
    this.close.emit();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.handleFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    
    if (event.dataTransfer && event.dataTransfer.files[0]) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  private handleFile(file: File): void {
    this.error.set(null);
    this.selectedFile.set(file);

    // Validate file type
    const validTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!validTypes.includes(file.type)) {
      this.error.set('Please upload a CSV or XLSX file');
      this.isValidFile.set(false);
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      this.error.set('File size must be less than 10MB');
      this.isValidFile.set(false);
      return;
    }

    // Parse file
    this.parseFile(file);
  }

  private parseFile(file: File): void {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        
        if (file.type === 'text/csv') {
          this.parseCSV(content);
        } else {
          // For XLSX files, we would need a library like xlsx
          // For now, we'll show an error
          this.error.set('XLSX files are not supported yet. Please use CSV format.');
          this.isValidFile.set(false);
        }
      } catch (error) {
        this.error.set('Error reading file');
        this.isValidFile.set(false);
      }
    };

    reader.readAsText(file);
  }

  private parseCSV(content: string): void {
    try {
      const lines = content.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        this.error.set('CSV file must contain at least a header row and one data row');
        this.isValidFile.set(false);
        return;
      }

      // Find the license plate column
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const licensePlateIndex = headers.findIndex(h => 
        h.includes('license') && h.includes('plate')
      );

      if (licensePlateIndex === -1) {
        this.error.set('CSV file must contain a "License Plate" column');
        this.isValidFile.set(false);
        return;
      }

      // Extract license plates
      const plates: string[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values[licensePlateIndex]) {
          plates.push(values[licensePlateIndex]);
        }
      }

      if (plates.length === 0) {
        this.error.set('No license plates found in the file');
        this.isValidFile.set(false);
        return;
      }

      this.isValidFile.set(true);
      this.error.set(null);
    } catch (error) {
      this.error.set('Error parsing CSV file');
      this.isValidFile.set(false);
    }
  }

  onImport(): void {
    if (!this.isValidFile() || !this.selectedFile()) {
      return;
    }

    this.isUploading.set(true);
    this.error.set(null);

    // Re-parse the file to get license plates for import
    this.parseFileForImport(this.selectedFile()!).then(plates => {
      this.fleetService.importLicensePlates(this.fleetId, plates).subscribe({
        next: (response: LicensePlateImportResponse) => {
          this.isUploading.set(false);
          this.success.emit(response);
          this.onClose();
        },
        error: (error) => {
          this.isUploading.set(false);
          this.error.set(error.message || 'Failed to import license plates');
        }
      });
    }).catch(error => {
      this.isUploading.set(false);
      this.error.set('Error processing file for import');
    });
  }

  onDownloadTemplate(): void {
    // Create CSV template
    const csvContent = 'License Plate\nMH12AB1234\nKA05MN5678\nDL09XY4321';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'license-plates-template.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  }

  onRemoveFile(): void {
    this.selectedFile.set(null);
    this.isValidFile.set(false);
    this.error.set(null);
  }

  private parseFileForImport(file: File): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          
          if (file.type === 'text/csv') {
            const plates = this.parseCSVForImport(content);
            resolve(plates);
          } else {
            reject(new Error('XLSX files are not supported yet. Please use CSV format.'));
          }
        } catch (error) {
          reject(new Error('Error reading file'));
        }
      };

      reader.readAsText(file);
    });
  }

  private parseCSVForImport(content: string): string[] {
    const lines = content.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      throw new Error('CSV file must contain at least a header row and one data row');
    }

    // Find the license plate column
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const licensePlateIndex = headers.findIndex(h => 
      h.includes('license') && h.includes('plate')
    );

    if (licensePlateIndex === -1) {
      throw new Error('CSV file must contain a "License Plate" column');
    }

    // Extract license plates
    const plates: string[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values[licensePlateIndex]) {
        plates.push(values[licensePlateIndex]);
      }
    }

    if (plates.length === 0) {
      throw new Error('No license plates found in the file');
    }

    return plates;
  }

  onViewFile(): void {
    if (this.selectedFile()) {
      // Parse the file to get license plates and emit to parent
      this.parseFileForImport(this.selectedFile()!).then(plates => {
        this.viewFile.emit({
          fleetName: this.selectedFile()?.name || 'File',
          licensePlates: plates
        });
      }).catch(error => {
        this.error.set('Error parsing file for preview');
      });
    }
  }
}
