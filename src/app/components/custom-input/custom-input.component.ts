import { Component, Input, Output, EventEmitter, forwardRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface ValidationRule {
  type: 'required' | 'email' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: any;
  message: string;
}

@Component({
  selector: 'app-custom-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomInputComponent),
      multi: true
    }
  ],
  templateUrl: './custom-input.component.html',
  styleUrls: ['./custom-input.component.scss']
})
export class CustomInputComponent implements OnInit, ControlValueAccessor {
  @Input() label: string = '';
  @Input() placeholder: string = '';
  @Input() type: 'text' | 'email' | 'tel' | 'password' | 'number' = 'text';
  @Input() required: boolean = false;
  @Input() disabled: boolean = false;
  @Input() validationRules: ValidationRule[] = [];
  @Input() showValidation: boolean = false;
  @Input() value: string = '';
  @Input() suffixTemplate: any = null; // For custom suffix content like buttons

  @Output() valueChange = new EventEmitter<string>();
  @Output() blur = new EventEmitter<void>();

  errorMessage: string = '';
  isTouched: boolean = false;

  private onChange = (value: string) => {};
  private onTouched = () => {};

  ngOnInit(): void {
    // Initialize with current value if provided
    if (this.value) {
      this.onChange(this.value);
    }
  }

  // ControlValueAccessor implementation
  writeValue(value: string): void {
    this.value = value || '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.onChange(this.value);
    this.valueChange.emit(this.value);
    this.validateField();
  }

  onBlur(): void {
    this.isTouched = true;
    this.onTouched();
    this.blur.emit();
    this.validateField();
  }

  validateField(): void {
    if (!this.showValidation) return;

    const previousError = this.errorMessage;
    this.errorMessage = '';

    for (const rule of this.validationRules) {
      if (!this.validateRule(rule)) {
        this.errorMessage = rule.message;
        break;
      }
    }

    // Only emit change if error message actually changed to prevent unnecessary updates
    if (previousError !== this.errorMessage) {
      // Trigger change detection if needed
      this.onChange(this.value);
    }
  }

  private validateRule(rule: ValidationRule): boolean {
    switch (rule.type) {
      case 'required':
        return this.value.trim().length > 0;
      
      case 'email':
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailPattern.test(this.value);
      
      case 'minLength':
        return this.value.length >= (rule.value || 0);
      
      case 'maxLength':
        return this.value.length <= (rule.value || 0);
      
      case 'pattern':
        if (rule.value instanceof RegExp) {
          return rule.value.test(this.value);
        }
        return true;
      
      case 'custom':
        // Custom validation function can be passed as rule.value
        if (typeof rule.value === 'function') {
          return rule.value(this.value);
        }
        return true;
      
      default:
        return true;
    }
  }

  get hasError(): boolean {
    return this.showValidation && this.errorMessage !== '' && this.isTouched;
  }

  get inputClasses(): string {
    let classes = 'custom-input-field';
    if (this.hasError) {
      classes += ' error';
    }
    if (this.disabled) {
      classes += ' disabled';
    }
    return classes;
  }
}
