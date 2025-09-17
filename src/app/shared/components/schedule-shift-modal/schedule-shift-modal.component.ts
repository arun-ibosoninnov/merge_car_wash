import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface ScheduleShiftData {
  employees: string[];
  shift: string;
  week: string;
}

@Component({
  selector: 'app-schedule-shift-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './schedule-shift-modal.component.html',
  styleUrls: ['./schedule-shift-modal.component.scss']
})
export class ScheduleShiftModalComponent {
  @Input() isOpen = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() saveSchedule = new EventEmitter<ScheduleShiftData>();

  scheduleData: ScheduleShiftData = {
    employees: [],
    shift: '',
    week: ''
  };

  // Mock data for dropdowns
  availableEmployees = [
    { id: '1', name: 'Darlene Robertson', avatar: 'assets/images/avatars/darlene.jpg' },
    { id: '2', name: 'Esther Howard', avatar: 'assets/images/avatars/esther.jpg' },
    { id: '3', name: 'Jane Cooper', avatar: 'assets/images/avatars/jane.jpg' },
    { id: '4', name: 'Floyd Miles', avatar: 'assets/images/avatars/floyd.jpg' },
    { id: '5', name: 'Jenny Wilson', avatar: null },
    { id: '6', name: 'John Doe', avatar: null },
    { id: '7', name: 'Mike Johnson', avatar: null },
    { id: '8', name: 'Sarah Wilson', avatar: null }
  ];

  availableShifts = [
    { id: '1', name: 'Morning Shift' },
    { id: '2', name: 'Afternoon Shift' },
    { id: '3', name: 'Night Shift' },
    { id: '4', name: 'Weekend Shift' }
  ];

  // Week navigation
  currentWeek = new Date();
  weekRange = '';

  // Dropdown states
  showEmployeesDropdown = false;
  showShiftDropdown = false;
  showWeekDropdown = false;

  // Search terms
  employeeSearchTerm = '';
  shiftSearchTerm = '';

  constructor() {
    this.updateWeekRange();
  }

  onClose(): void {
    this.closeModal.emit();
  }

  onSave(): void {
    this.saveSchedule.emit(this.scheduleData);
    this.closeModal.emit();
  }

  toggleEmployeesDropdown(): void {
    this.showEmployeesDropdown = !this.showEmployeesDropdown;
    this.showShiftDropdown = false;
    this.showWeekDropdown = false;
  }

  toggleShiftDropdown(): void {
    this.showShiftDropdown = !this.showShiftDropdown;
    this.showEmployeesDropdown = false;
    this.showWeekDropdown = false;
  }

  toggleWeekDropdown(): void {
    this.showWeekDropdown = !this.showWeekDropdown;
    this.showEmployeesDropdown = false;
    this.showShiftDropdown = false;
  }

  selectEmployee(employee: any): void {
    if (!this.scheduleData.employees.includes(employee.id)) {
      this.scheduleData.employees.push(employee.id);
    }
    this.showEmployeesDropdown = false;
  }

  toggleEmployeeSelection(employee: any): void {
    const index = this.scheduleData.employees.indexOf(employee.id);
    if (index > -1) {
      this.scheduleData.employees.splice(index, 1);
    } else {
      this.scheduleData.employees.push(employee.id);
    }
  }

  isEmployeeSelected(employeeId: string): boolean {
    return this.scheduleData.employees.includes(employeeId);
  }

  toggleSelectAll(): void {
    if (this.isAllSelected()) {
      this.scheduleData.employees = [];
    } else {
      this.scheduleData.employees = this.getFilteredEmployees().map(emp => emp.id);
    }
  }

  isAllSelected(): boolean {
    const filteredEmployees = this.getFilteredEmployees();
    return filteredEmployees.length > 0 && 
           filteredEmployees.every(emp => this.scheduleData.employees.includes(emp.id));
  }

  getEmployeeInitials(name: string): string {
    const names = name.split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[1].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }

  removeEmployee(employeeId: string): void {
    this.scheduleData.employees = this.scheduleData.employees.filter(id => id !== employeeId);
  }

  selectShift(shift: any): void {
    this.scheduleData.shift = shift.id;
    this.showShiftDropdown = false;
  }

  getSelectedEmployeesText(): string {
    if (this.scheduleData.employees.length === 0) {
      return 'Select employees';
    }
    if (this.scheduleData.employees.length === this.availableEmployees.length) {
      return `Selected (${this.scheduleData.employees.length}/${this.availableEmployees.length})`;
    }
    return `Selected (${this.scheduleData.employees.length}/${this.availableEmployees.length})`;
  }

  getSelectedShiftText(): string {
    if (!this.scheduleData.shift) {
      return 'Select shift';
    }
    const shift = this.availableShifts.find(s => s.id === this.scheduleData.shift);
    return shift ? shift.name : 'Select shift';
  }

  getFilteredEmployees(): any[] {
    return this.availableEmployees.filter(employee =>
      employee.name.toLowerCase().includes(this.employeeSearchTerm.toLowerCase())
    );
  }

  getFilteredShifts(): any[] {
    return this.availableShifts.filter(shift =>
      shift.name.toLowerCase().includes(this.shiftSearchTerm.toLowerCase())
    );
  }

  navigateWeek(direction: 'prev' | 'next'): void {
    const daysToAdd = direction === 'next' ? 7 : -7;
    this.currentWeek = new Date(this.currentWeek.getTime() + (daysToAdd * 24 * 60 * 60 * 1000));
    this.updateWeekRange();
  }

  private updateWeekRange(): void {
    const startOfWeek = new Date(this.currentWeek);
    const dayOfWeek = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    const formatDate = (date: Date): string => {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
    };

    this.weekRange = `${formatDate(startOfWeek)} - ${formatDate(endOfWeek)}`;
    this.scheduleData.week = this.weekRange;
  }

  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.modal-content') && !target.closest('.dropdown')) {
      this.showEmployeesDropdown = false;
      this.showShiftDropdown = false;
      this.showWeekDropdown = false;
    }
  }
}
