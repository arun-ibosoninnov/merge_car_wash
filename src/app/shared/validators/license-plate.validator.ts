import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class LicensePlateValidator {
  /**
   * Common USA license plate patterns:
   * - ABC-123 (3 letters, dash, 3 numbers)
   * - ABC 123 (3 letters, space, 3 numbers)
   * - ABCD123 (4 letters, 3 numbers)
   * - AB1234 (2 letters, 4 numbers)
   * - 123ABC (3 numbers, 3 letters)
   * - 1ABC234 (1 number, 3 letters, 3 numbers)
   * - ABC1234 (3 letters, 4 numbers)
   * - A123456 (1 letter, 6 numbers)
   * - 12ABC34 (2 numbers, 3 letters, 2 numbers)
   */
  static readonly USA_LICENSE_PLATE_PATTERNS = [
    /^[A-Z]{3}[-\s]?[0-9]{3}$/,           // ABC-123, ABC 123, ABC123
    /^[A-Z]{2}[-\s]?[0-9]{4}$/,           // AB-1234, AB 1234, AB1234
    /^[A-Z]{4}[-\s]?[0-9]{3}$/,           // ABCD-123, ABCD 123, ABCD123
    /^[0-9]{3}[-\s]?[A-Z]{3}$/,           // 123-ABC, 123 ABC, 123ABC
    /^[0-9]{1}[A-Z]{3}[-\s]?[0-9]{3}$/,   // 1ABC-123, 1ABC 123, 1ABC123
    /^[A-Z]{3}[-\s]?[0-9]{4}$/,           // ABC-1234, ABC 1234, ABC1234
    /^[A-Z]{1}[-\s]?[0-9]{6}$/,           // A-123456, A 123456, A123456
    /^[0-9]{2}[A-Z]{3}[-\s]?[0-9]{2}$/,   // 12ABC-34, 12ABC 34, 12ABC34
    /^[A-Z]{2}[-\s]?[0-9]{2}[A-Z]{2}$/,   // AB-12CD, AB 12CD, AB12CD
    /^[0-9]{4}[A-Z]{2}$/,                 // 1234AB
    /^[A-Z]{6}$/,                         // ABCDEF (some specialty plates)
    /^[0-9]{6}$/,                         // 123456 (some specialty plates)
    /^[A-Z]{1}[0-9]{2}[-\s]?[A-Z]{3}$/,   // A12-ABC, A12 ABC, A12ABC
    /^[A-Z]{2}[0-9]{1}[-\s]?[A-Z]{3}$/    // AB1-ABC, AB1 ABC, AB1ABC
  ];

  /**
   * Validator function for USA license plates
   * @param control - The form control to validate
   * @returns ValidationErrors | null
   */
  static usaLicensePlate(control: AbstractControl): ValidationErrors | null {
    if (!control.value) {
      return null; // Let required validator handle empty values
    }

    const licensePlate = control.value.toString().trim().toUpperCase();
    
    // Check minimum and maximum length
    if (licensePlate.length < 2) {
      return { 
        usaLicensePlate: { 
          value: control.value,
          message: 'License plate must be at least 2 characters long'
        } 
      };
    }

    if (licensePlate.length > 8) {
      return { 
        usaLicensePlate: { 
          value: control.value,
          message: 'License plate cannot exceed 8 characters'
        } 
      };
    }

    // Check if it contains only valid characters (letters, numbers, spaces, dashes)
    if (!/^[A-Z0-9\s\-]+$/.test(licensePlate)) {
      return { 
        usaLicensePlate: { 
          value: control.value,
          message: 'License plate can only contain letters, numbers, spaces, and dashes'
        } 
      };
    }

    // Check if it matches any valid USA license plate pattern
    const isValidPattern = LicensePlateValidator.USA_LICENSE_PLATE_PATTERNS.some(
      pattern => pattern.test(licensePlate)
    );

    if (!isValidPattern) {
      return { 
        usaLicensePlate: { 
          value: control.value,
          message: 'Please enter a valid USA license plate format (e.g., ABC-123, AB-1234, 123-ABC)'
        } 
      };
    }

    return null; // Valid license plate
  }

  /**
   * Format license plate to standard format (uppercase, proper spacing)
   * @param licensePlate - Raw license plate string
   * @returns Formatted license plate or original if invalid
   */
  static formatLicensePlate(licensePlate: string): string {
    if (!licensePlate) return licensePlate;

    let formatted = licensePlate.trim().toUpperCase();
    
    // Remove extra spaces and replace multiple spaces/dashes with single ones
    formatted = formatted.replace(/[\s\-]+/g, ' ').trim();
    
    // For common 6-character plates, add dash format if no separator exists
    if (/^[A-Z]{3}[0-9]{3}$/.test(formatted)) {
      formatted = formatted.substring(0, 3) + '-' + formatted.substring(3);
    } else if (/^[A-Z]{2}[0-9]{4}$/.test(formatted)) {
      formatted = formatted.substring(0, 2) + '-' + formatted.substring(2);
    } else if (/^[0-9]{3}[A-Z]{3}$/.test(formatted)) {
      formatted = formatted.substring(0, 3) + '-' + formatted.substring(3);
    }

    return formatted;
  }

  /**
   * Check if license plate is valid USA format
   * @param licensePlate - License plate to validate
   * @returns boolean
   */
  static isValidUsaLicensePlate(licensePlate: string): boolean {
    if (!licensePlate) return false;
    
    const control = { value: licensePlate } as AbstractControl;
    return LicensePlateValidator.usaLicensePlate(control) === null;
  }

  /**
   * Get suggestions for common license plate formats
   * @returns Array of example formats
   */
  static getFormatExamples(): string[] {
    return [
      'ABC-123',
      'AB-1234', 
      'ABCD-123',
      '123-ABC',
      '1ABC-123',
      'ABC-1234',
      'A-123456'
    ];
  }
}

/**
 * Factory function to create USA license plate validator
 * @returns ValidatorFn
 */
export function usaLicensePlateValidator(): ValidatorFn {
  return LicensePlateValidator.usaLicensePlate;
}
