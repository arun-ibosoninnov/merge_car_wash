import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil, finalize } from 'rxjs';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { PaginationBarComponent, PaginationData } from '../shared/components/pagination-bar/pagination-bar.component';
import { EmptyResultComponent } from '../shared/components/empty-result/empty-result.component';
import { RewardsService, RewardsSummary, RewardsHistoryItem, RewardsFilters, RewardType, RewardStatus, RewardsPagination } from '../services/rewards.service';

@Component({
  selector: 'app-rewards',
  standalone: true,
  imports: [CommonModule, RouterModule, SideNavComponent, HeaderComponent, PaginationBarComponent, EmptyResultComponent],
  templateUrl: './rewards.component.html',
  styleUrls: ['./rewards.component.scss']
})
export class RewardsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  // UI State
  isDropdownOpen = false;
  currentPeriod = 'All Time';
  isLoading = false;
  
  // Data
  lifetimeRewards = '$0.00';
  periodOptions = ['Today', 'This Week', 'This Month', 'This Year', 'All Time', 'Custom Period'];
  
  // Pagination
  paginationData: PaginationData = {
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10
  };
  itemsPerPageOptions = [10, 25, 50, 100];
  
  // Reward Progress
  singleWashProgress = {
    current: 0,
    total: 50,
    reward: '$3 for 50 washes',
    wonToday: '$0 won today'
  };

  membershipProgress = {
    reward: '$5 for each membership',
    description: 'Sell any membership.',
    wonToday: '$0 won today'
  };
  
  // Rewards History
  rewardsHistory: RewardsHistoryItem[] = [];

  constructor(private rewardsService: RewardsService) { }

  ngOnInit(): void {
    this.loadRewardsSummary();
    this.loadRewardsHistory();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    const dropdown = target.closest('.custom-dropdown');
    if (!dropdown && this.isDropdownOpen) {
      this.isDropdownOpen = false;
    }
  }

  toggleDropdown(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  selectPeriod(period: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.currentPeriod = period;
    this.isDropdownOpen = false;
    this.filterDataByPeriod();
  }

  onPageChange(page: number): void {
    this.paginationData.currentPage = page;
    this.loadPageData();
  }

  onItemsPerPageChange(itemsPerPage: number): void {
    this.paginationData.itemsPerPage = itemsPerPage;
    this.paginationData.currentPage = 1;
    this.loadPageData();
  }

  private loadRewardsSummary(): void {
    this.rewardsService.getRewardsSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (summary) => {
          this.lifetimeRewards = `$${summary.lifetimeRewards.toFixed(2)}`;
          this.singleWashProgress = summary.singleWashProgress;
          this.membershipProgress = summary.membershipProgress;
        },
        error: (error) => {
          console.error('Error loading rewards summary:', error);
        }
      });
  }

  private loadRewardsHistory(): void {
    this.isLoading = true;
    const filters = this.getFiltersForCurrentPeriod();
    
    this.rewardsService.getRewardsHistory(filters)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          this.rewardsHistory = response.history;
          this.updatePaginationData(response.pagination);
        },
        error: (error) => {
          console.error('Error loading rewards history:', error);
          this.rewardsHistory = [];
          this.paginationData = {
            currentPage: 1,
            totalPages: 1,
            totalItems: 0,
            itemsPerPage: this.paginationData.itemsPerPage
          };
        }
      });
  }

  private filterDataByPeriod(): void {
    this.paginationData.currentPage = 1;
    this.loadRewardsHistory();
  }

  private loadPageData(): void {
    this.loadRewardsHistory();
  }

  private getFiltersForCurrentPeriod(): RewardsFilters {
    const now = new Date();
    const filters: RewardsFilters = {
      page: this.paginationData.currentPage,
      limit: this.paginationData.itemsPerPage
    };

    switch (this.currentPeriod) {
      case 'Today':
        const today = this.formatDateForAPI(now);
        filters.start_date = today;
        filters.end_date = today;
        break;
      case 'This Week':
        const startOfWeek = this.getStartOfWeek(now);
        const endOfWeek = this.getEndOfWeek(now);
        filters.start_date = this.formatDateForAPI(startOfWeek);
        filters.end_date = this.formatDateForAPI(endOfWeek);
        break;
      case 'This Month':
        const startOfMonth = this.getStartOfMonth(now);
        const endOfMonth = this.getEndOfMonth(now);
        filters.start_date = this.formatDateForAPI(startOfMonth);
        filters.end_date = this.formatDateForAPI(endOfMonth);
        break;
      case 'This Year':
        const startOfYear = this.getStartOfYear(now);
        const endOfYear = this.getEndOfYear(now);
        filters.start_date = this.formatDateForAPI(startOfYear);
        filters.end_date = this.formatDateForAPI(endOfYear);
        break;
      case 'All Time':
        // No date filters for all time - API will return all data
        break;
      case 'Custom Period':
        // TODO: Implement custom period selection with date picker
        // For now, treat as All Time
        break;
    }

    return filters;
  }

  private formatDateForAPI(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private getStartOfWeek(date: Date): Date {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day;
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);
    return startOfWeek;
  }

  private getEndOfWeek(date: Date): Date {
    const endOfWeek = this.getStartOfWeek(date);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);
    return endOfWeek;
  }

  private getStartOfMonth(date: Date): Date {
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);
    return startOfMonth;
  }

  private getEndOfMonth(date: Date): Date {
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);
    return endOfMonth;
  }

  private getStartOfYear(date: Date): Date {
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    startOfYear.setHours(0, 0, 0, 0);
    return startOfYear;
  }

  private getEndOfYear(date: Date): Date {
    const endOfYear = new Date(date.getFullYear(), 11, 31);
    endOfYear.setHours(23, 59, 59, 999);
    return endOfYear;
  }

  private updatePaginationData(pagination?: RewardsPagination): void {
    if (pagination) {
      // Use the pagination data from the service (already adjusted for grouped items)
      this.paginationData = {
        currentPage: pagination.page,
        totalPages: pagination.totalPages,
        totalItems: pagination.total,
        itemsPerPage: pagination.limit
      };
    } else {
      // Fallback to current data length if no pagination data
      this.paginationData.totalItems = this.rewardsHistory.length;
      this.paginationData.totalPages = Math.max(Math.ceil(this.paginationData.totalItems / this.paginationData.itemsPerPage), 1);
    }
  }
}
