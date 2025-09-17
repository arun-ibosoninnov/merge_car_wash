import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

@Component({
  selector: 'app-pagination-bar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pagination-bar.component.html',
  styleUrls: ['./pagination-bar.component.scss']
})
export class PaginationBarComponent {
  @Input() paginationData!: PaginationData;
  @Input() itemsPerPageOptions: number[] = [10, 25, 50];
  
  @Output() pageChange = new EventEmitter<number>();
  @Output() itemsPerPageChange = new EventEmitter<number>();

  isDropdownOpen = false;

  get paginationInfo(): string {
    if (this.paginationData.totalItems === 0) {
      return 'No items to display';
    }
    
    const start = (this.paginationData.currentPage - 1) * this.paginationData.itemsPerPage + 1;
    const end = Math.min(this.paginationData.currentPage * this.paginationData.itemsPerPage, this.paginationData.totalItems);
    return `Items ${start} - ${end} of ${this.paginationData.totalItems}`;
  }

  onFirstPage(): void {
    if (this.paginationData.currentPage > 1) {
      this.pageChange.emit(1);
    }
  }

  onPreviousPage(): void {
    if (this.paginationData.currentPage > 1) {
      this.pageChange.emit(this.paginationData.currentPage - 1);
    }
  }

  onNextPage(): void {
    if (this.paginationData.currentPage < this.paginationData.totalPages) {
      this.pageChange.emit(this.paginationData.currentPage + 1);
    }
  }

  onLastPage(): void {
    if (this.paginationData.currentPage < this.paginationData.totalPages) {
      this.pageChange.emit(this.paginationData.totalPages);
    }
  }

  onItemsPerPageChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const newItemsPerPage = parseInt(select.value, 10);
    this.itemsPerPageChange.emit(newItemsPerPage);
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  closeDropdown(): void {
    // Small delay to allow click events to propagate
    setTimeout(() => {
      this.isDropdownOpen = false;
    }, 150);
  }

  selectOption(option: number, event: Event): void {
    event.stopPropagation();
    this.itemsPerPageChange.emit(option);
    this.isDropdownOpen = false;
  }
}
