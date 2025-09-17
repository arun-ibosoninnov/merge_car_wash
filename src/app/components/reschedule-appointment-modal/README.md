# Reschedule Appointment Modal Component

This component provides a modal interface for rescheduling appointments with a custom date and time picker.

## Features

- Modal dialog with backdrop blur effect
- Custom date picker with calendar view
- Time slot selection
- Information banner about appointment duration
- Responsive design for mobile and desktop
- Loading states during API calls
- Error handling

## Usage

```html
<app-reschedule-appointment-modal
  [isVisible]="isRescheduleModalVisible"
  [appointment]="appointmentToReschedule"
  (closeModal)="onRescheduleModalClose()"
  (updateAppointment)="onRescheduleUpdate($event)">
</app-reschedule-appointment-modal>
```

## Input Properties

- `isVisible: boolean` - Controls the visibility of the modal
- `appointment: Appointment | null` - The appointment to be rescheduled

## Output Events

- `closeModal: EventEmitter<void>` - Emitted when the modal is closed
- `updateAppointment: EventEmitter<{appointmentId: string, payload: any}>` - Emitted when the update button is clicked

## API Integration

The component creates a payload with the following structure:

```typescript
{
  appointment_status: "confirmed",
  employee_id: string,
  customer_id: string,
  vehicle_id: "815536a5-3a75-4bf4-9943-22ca1db8e36a",
  package_id: string,
  location_id: string,
  appointment_time: string, // ISO string
  source: "web",
  duration: "10 minutes"
}
```

## Styling

The component uses SCSS with:
- Flexbox layout
- CSS Grid for calendar
- Responsive breakpoints
- Smooth transitions and animations
- Consistent color scheme with the design system

## Dependencies

- Custom Date Picker Component
- PrimeNG Button Module
- Angular Forms and Common modules
