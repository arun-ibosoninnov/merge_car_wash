# Phone Validator Utility

A comprehensive USA phone number validation utility for Angular forms.

## Features

- ✅ Validates USA standard phone number formats
- ✅ Supports multiple input formats
- ✅ Validates area codes and exchange codes
- ✅ Provides helpful error messages
- ✅ Includes formatting and utility functions

## Supported Phone Number Formats

- `(123) 456-7890`
- `123-456-7890`
- `123.456.7890`
- `123 456 7890`
- `1234567890`
- `+1 123 456 7890`
- `+1 (123) 456-7890`
- `+1-123-456-7890`

## Usage

### Basic Validation

```typescript
import { usaPhoneValidator } from '../../shared/validators/phone.validator';

// In your component
this.form = this.fb.group({
  phoneNumber: ['', [Validators.required, usaPhoneValidator()]]
});
```

### Strict Validation (No Country Code)

```typescript
import { usaPhoneStrictValidator } from '../../shared/validators/phone.validator';

this.form = this.fb.group({
  phoneNumber: ['', [Validators.required, usaPhoneStrictValidator()]]
});
```

### Error Handling

```typescript
getPhoneError(fieldName: string): string {
  const field = this.form.get(fieldName);
  if (field?.errors && field.touched) {
    if (field.errors['required']) return 'Phone number is required';
    if (field.errors['usaPhone']) return field.errors['usaPhone'].message;
  }
  return '';
}
```

### Utility Functions

```typescript
import { PhoneValidator } from '../../shared/validators/phone.validator';

// Format phone number
const formatted = PhoneValidator.formatUsaPhone('1234567890');
// Result: "(123) 456-7890"

// Remove formatting
const digitsOnly = PhoneValidator.stripFormatting('(123) 456-7890');
// Result: "1234567890"

// Check if valid
const isValid = PhoneValidator.isValidUsaPhone('(123) 456-7890');
// Result: true
```

## Validation Rules

1. **Length**: Must contain exactly 10 digits (excluding country code)
2. **Area Code**: Cannot start with 0 or 1
3. **Exchange Code**: Cannot start with 0 or 1
4. **Format**: Must match supported USA phone number patterns

## Error Messages

The validator provides specific error messages:
- "Please enter a valid USA phone number (e.g., (123) 456-7890)"
- "Phone number must contain exactly 10 digits"
- "Area code cannot start with 0 or 1"
- "Exchange code cannot start with 0 or 1"

## Components Using This Validator

- `profile-details.component.ts`
- `business-profile.component.ts`
- `add-customer-modal.component.ts`

---

# ZIP Code Validator Utility

A comprehensive USA ZIP code validation utility for Angular forms.

## Features

- ✅ Validates USA standard ZIP code formats (5-digit and ZIP+4)
- ✅ Supports multiple input formats  
- ✅ Validates against invalid ZIP code prefixes
- ✅ Provides helpful error messages
- ✅ Includes formatting and utility functions
- ✅ Basic state/region mapping functionality

## Supported ZIP Code Formats

- `12345` (5-digit)
- `12345-6789` (ZIP+4)
- `12345 6789` (ZIP+4 with space)

## Usage

### Basic Validation (5-digit or ZIP+4)

```typescript
import { usaZipCodeValidator } from '../../shared/validators/zipcode.validator';

// In your component
this.form = this.fb.group({
  zipCode: ['', [Validators.required, usaZipCodeValidator()]]
});
```

### 5-Digit Only Validation

```typescript
import { usaZipCode5Validator } from '../../shared/validators/zipcode.validator';

this.form = this.fb.group({
  zipCode: ['', [Validators.required, usaZipCode5Validator()]]
});
```

### ZIP+4 Only Validation

```typescript
import { usaZipCodePlus4Validator } from '../../shared/validators/zipcode.validator';

this.form = this.fb.group({
  zipCode: ['', [Validators.required, usaZipCodePlus4Validator()]]
});
```

### Error Handling

```typescript
getZipCodeError(fieldName: string): string {
  const field = this.form.get(fieldName);
  if (field?.errors && field.touched) {
    if (field.errors['required']) return 'ZIP code is required';
    if (field.errors['usaZipCode']) return field.errors['usaZipCode'].message;
    if (field.errors['usaZipCode5']) return field.errors['usaZipCode5'].message;
    if (field.errors['usaZipCodePlus4']) return field.errors['usaZipCodePlus4'].message;
  }
  return '';
}
```

### Utility Functions

```typescript
import { ZipCodeValidator } from '../../shared/validators/zipcode.validator';

// Format ZIP code
const formatted = ZipCodeValidator.formatUsaZipCode('123456789');
// Result: "12345-6789"

// Remove formatting
const digitsOnly = ZipCodeValidator.stripFormatting('12345-6789');
// Result: "123456789"

// Check ZIP code type
const type = ZipCodeValidator.getZipCodeType('12345-6789');
// Result: "zip+4"

// Get state from ZIP code
const state = ZipCodeValidator.getStateFromZipCode('90210');
// Result: "CA"

// Check if valid
const isValid = ZipCodeValidator.isValidUsaZipCode('12345');
// Result: true
```

## Validation Rules

1. **Length**: Must be 5 digits or 9 digits (5+4)
2. **Format**: Must match supported USA ZIP code patterns
3. **Prefix Validation**: Rejects known invalid prefixes (00, 96-99)
4. **ZIP+4 Format**: If extended format is used, must be properly formatted

## Error Messages

The validator provides specific error messages:
- "Please enter a valid USA ZIP code (e.g., 12345 or 12345-6789)"
- "Please enter a valid 5-digit USA ZIP code (e.g., 12345)"
- "Please enter a valid ZIP+4 code (e.g., 12345-6789)"
- "ZIP+4 format should be 12345-6789 or 12345 6789"

## Components Using ZIP Code Validator

- `address-form.component.ts`
- `location-details-modal.component.ts`

## State Mapping

The validator includes basic ZIP code to state mapping for common ranges. This is a simplified mapping suitable for basic geographic validation. For production applications requiring precise geographic data, consider using a more comprehensive ZIP code database. 