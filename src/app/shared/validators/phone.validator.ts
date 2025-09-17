import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class PhoneValidator {
  /**
   * USA phone number formats supported:
   * - (123) 456-7890
   * - 123-456-7890
   * - 123.456.7890
   * - 123 456 7890
   * - 1234567890
   * - +1 123 456 7890
   * - +1 (123) 456-7890
   * - +1-123-456-7890
   */
  static readonly USA_PHONE_PATTERN = /^(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})$/;

  /**
   * Strict USA phone number pattern (10 digits only)
   * Formats: 1234567890, 123-456-7890, (123) 456-7890, 123.456.7890, 123 456 7890
   */
  static readonly USA_PHONE_STRICT_PATTERN = /^(\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})$/;

  /**
   * Validator function for USA phone numbers
   * @param control - The form control to validate
   * @returns ValidationErrors | null
   */
  static usaPhone(control: AbstractControl): ValidationErrors | null {
    if (!control.value) {
      return null; // Let required validator handle empty values
    }

    const phoneNumber = control.value.toString().trim();
    
    // Check if it matches USA phone pattern
    if (!PhoneValidator.USA_PHONE_PATTERN.test(phoneNumber)) {
      return { 
        usaPhone: { 
          value: phoneNumber,
          message: 'Please enter a valid phone number '
        } 
      };
    }

    // Extract digits only to validate area code and exchange code
    const digitsOnly = phoneNumber.replace(/\D/g, '');
    
    // Remove country code if present
    const phoneDigits = digitsOnly.startsWith('1') && digitsOnly.length === 11 
      ? digitsOnly.substring(1) 
      : digitsOnly;

    if (phoneDigits.length !== 10) {
      return { 
        usaPhone: { 
          value: phoneNumber,
          message: 'Phone number must contain exactly 10 digits'
        } 
      };
    }

    // Validate area code (first 3 digits)
    const areaCode = phoneDigits.substring(0, 3);
    if (areaCode.charAt(0) === '0' || areaCode.charAt(0) === '1') {
      return { 
        usaPhone: { 
          value: phoneNumber,
          message: 'Area code cannot start with 0 or 1'
        } 
      };
    }

    // Validate exchange code (middle 3 digits)
    const exchangeCode = phoneDigits.substring(3, 6);
    if (exchangeCode.charAt(0) === '0' || exchangeCode.charAt(0) === '1') {
      return { 
        usaPhone: { 
          value: phoneNumber,
          message: 'Exchange code cannot start with 0 or 1'
        } 
      };
    }

    return null; // Valid phone number
  }

  /**
   * Validator function for strict USA phone numbers (no country code allowed)
   * @param control - The form control to validate
   * @returns ValidationErrors | null
   */
  static usaPhoneStrict(control: AbstractControl): ValidationErrors | null {
    if (!control.value) {
      return null; // Let required validator handle empty values
    }

    const phoneNumber = control.value.toString().trim();
    
    if (!PhoneValidator.USA_PHONE_STRICT_PATTERN.test(phoneNumber)) {
      return { 
        usaPhoneStrict: { 
          value: phoneNumber,
          message: 'Please enter a valid  phone number without country code '
        } 
      };
    }

    return PhoneValidator.usaPhone(control);
  }

  /**
   * Format phone number to standard USA format: (123) 456-7890
   * @param phoneNumber - Raw phone number string
   * @returns Formatted phone number or original if invalid
   */
  static formatUsaPhone(phoneNumber: string): string {
    if (!phoneNumber) return phoneNumber;

    const digitsOnly = phoneNumber.replace(/\D/g, '');
    
    // Remove country code if present
    const phoneDigits = digitsOnly.startsWith('1') && digitsOnly.length === 11 
      ? digitsOnly.substring(1) 
      : digitsOnly;

    if (phoneDigits.length === 10) {
      return `(${phoneDigits.substring(0, 3)}) ${phoneDigits.substring(3, 6)}-${phoneDigits.substring(6)}`;
    }

    return phoneNumber; // Return original if can't format
  }

  /**
   * Remove formatting from phone number (digits only)
   * @param phoneNumber - Formatted phone number
   * @returns Digits only string
   */
  static stripFormatting(phoneNumber: string): string {
    if (!phoneNumber) return phoneNumber;
    return phoneNumber.replace(/\D/g, '');
  }

  /**
   * Check if phone number is valid USA format
   * @param phoneNumber - Phone number to validate
   * @returns boolean
   */
  static isValidUsaPhone(phoneNumber: string): boolean {
    if (!phoneNumber) return false;
    
    const control = { value: phoneNumber } as AbstractControl;
    return PhoneValidator.usaPhone(control) === null;
  }
}

/**
 * Factory function to create USA phone validator
 * @returns ValidatorFn
 */
export function usaPhoneValidator(): ValidatorFn {
  return PhoneValidator.usaPhone;
}

/**
 * Factory function to create strict USA phone validator
 * @returns ValidatorFn
 */
export function usaPhoneStrictValidator(): ValidatorFn {
  return PhoneValidator.usaPhoneStrict;
} 