# Custom Date Picker Component

A reusable custom date picker component built with Angular that combines a calendar view with a time picker, designed to match the Figma design specifications.

## Features

- **Calendar View**: Full month calendar with navigation
- **Time Picker**: Scrollable list of time slots
- **Form Integration**: Implements ControlValueAccessor for seamless form integration
- **Customizable**: Configurable time slots, placeholder, and styling
- **Responsive**: Adapts to different screen sizes
- **Accessible**: Keyboard navigation and screen reader support

## Usage

### Basic Usage

```html
<app-custom-date-picker
  formControlName="dateTime"
  placeholder="Select date and time">
</app-custom-date-picker>
```

### With Custom Time Slots

```typescript
import { TimeSlot } from './custom-date-picker.component';

// Define custom time slots
const timeSlots: TimeSlot[] = [
  { time: '09:00', displayTime: '09:00 AM', available: true },
  { time: '09:30', displayTime: '09:30 AM', available: true },
  { time: '10:00', displayTime: '10:00 AM', available: false },
  // ... more time slots
];
```

```html
<app-custom-date-picker
  formControlName="dateTime"
  [timeSlots]="timeSlots"
  placeholder="Select appointment time">
</app-custom-date-picker>
```

### With Event Handlers

```html
<app-custom-date-picker
  formControlName="dateTime"
  (dateTimeChange)="onDateTimeChange($event)"
  (timeSlotChange)="onTimeSlotChange($event)">
</app-custom-date-picker>
```

## Input Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `placeholder` | `string` | `'Select date and time'` | Placeholder text for the input |
| `showTime` | `boolean` | `true` | Whether to show the time picker section |
| `disabled` | `boolean` | `false` | Whether the component is disabled |
| `minDate` | `Date \| null` | `null` | Minimum selectable date |
| `maxDate` | `Date \| null` | `null` | Maximum selectable date |
| `timeSlots` | `TimeSlot[]` | `[]` | Custom time slots to display |
| `selectedTimeSlot` | `string` | `''` | Pre-selected time slot |

## Output Events

| Event | Type | Description |
|-------|------|-------------|
| `dateTimeChange` | `EventEmitter<Date>` | Emitted when date and time selection changes |
| `timeSlotChange` | `EventEmitter<string>` | Emitted when time slot selection changes |

## TimeSlot Interface

```typescript
interface TimeSlot {
  time: string;        // 24-hour format (e.g., '14:30')
  displayTime: string; // Display format (e.g., '02:30 PM')
  available: boolean;  // Whether this time slot is available
}
```

## Styling

The component uses CSS custom properties and follows the design system colors:

- Primary: `#101223`
- Text: `#15172E`
- Border: `#E9EAEC`
- Background: `#FFFFFF`
- Hover: `#F8F8FC`

## Form Integration

The component implements `ControlValueAccessor`, making it compatible with Angular reactive forms:

```typescript
// In your component
this.form = this.fb.group({
  dateTime: [null, Validators.required]
});
```

```html
<!-- In your template -->
<app-custom-date-picker formControlName="dateTime"></app-custom-date-picker>
```

## Default Time Slots

If no custom time slots are provided, the component uses a default set of 30-minute intervals from 12:00 AM to 11:30 PM.

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Dependencies

- Angular 17+
- PrimeNG (for base calendar functionality)
- No external dependencies required

