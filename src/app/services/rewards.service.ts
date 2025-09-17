import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, catchError, throwError, map } from 'rxjs';

import { ApiService } from './api.service';
import { ApiResponse } from '../shared/types';

// Reward Types
export type RewardType = 'single_wash' | 'membership';
export type RewardStatus = 'earned' | 'pending' | 'redeemed';

export interface RewardRecord {
  id: string;
  employee_id: string;
  reward_type: RewardType;
  count_at_time: number;
  reward_value: number;
  status: RewardStatus;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export interface RewardsPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RewardsApiResponse {
  data: RewardRecord[];
  pagination: RewardsPagination;
}

export interface RewardsSummary {
  lifetimeRewards: number;
  singleWashProgress: {
    current: number;
    total: number;
    reward: string;
    wonToday: string;
  };
  membershipProgress: {
    reward: string;
    description: string;
    wonToday: string;
  };
}

export interface RewardsHistoryItem {
  date: string;
  singleWashReward: string;
  membershipReward: string;
  totalRewards: string;
}

export interface RewardsFilters {
  page?: number;
  limit?: number;
  start_date?: string;
  end_date?: string;
  reward_type?: RewardType;
  status?: RewardStatus;
}

@Injectable({
  providedIn: 'root'
})
export class RewardsService {
  private readonly rewardsSubject = new BehaviorSubject<RewardRecord[]>([]);
  public readonly rewards$ = this.rewardsSubject.asObservable();

  private readonly summarySubject = new BehaviorSubject<RewardsSummary | null>(null);
  public readonly summary$ = this.summarySubject.asObservable();

  private readonly loadingSubject = new BehaviorSubject<boolean>(false);
  public readonly loading$ = this.loadingSubject.asObservable();

  constructor(private readonly apiService: ApiService) {}

  // Get rewards with pagination and filters
  getRewards(filters: RewardsFilters = {}): Observable<ApiResponse<RewardsApiResponse>> {
    this.loadingSubject.next(true);
    
    const params: Record<string, any> = {
      page: filters.page || 1,
      limit: filters.limit || 10
    };

    // Only add date filters if they are provided (not for "All Time")
    if (filters.start_date) {
      params['start_date'] = filters.start_date;
    }
    if (filters.end_date) {
      params['end_date'] = filters.end_date;
    }
    if (filters.reward_type) {
      params['reward_type'] = filters.reward_type;
    }
    if (filters.status) {
      params['status'] = filters.status;
    }

    return this.apiService.get<RewardsApiResponse>('attendant/rewards', params).pipe(
      tap((response) => {
        if (response.status && response.data) {
          this.rewardsSubject.next(response.data.data);
        }
      }),
      catchError(error => {
        console.error('Error fetching rewards:', error);
        return throwError(() => error);
      }),
      tap(() => this.loadingSubject.next(false))
    );
  }

  // Get rewards summary for dashboard cards
  getRewardsSummary(): Observable<RewardsSummary> {
    return this.getRewards({ limit: 1000 }).pipe(
      map(response => {
        if (!response.status || !response.data) {
          return this.getDefaultSummary();
        }

        const rewards = response.data.data;
        const today = new Date().toISOString().split('T')[0];
        
        // Calculate lifetime rewards
        const lifetimeRewards = rewards.reduce((total, reward) => {
          return total + (reward.status === 'earned' ? reward.reward_value : 0);
        }, 0);

        // Calculate today's rewards
        const todayRewards = rewards.filter(reward => 
          reward.created_at.startsWith(today) && reward.status === 'earned'
        );

        const singleWashToday = todayRewards
          .filter(reward => reward.reward_type === 'single_wash')
          .reduce((total, reward) => total + reward.reward_value, 0);

        const membershipToday = todayRewards
          .filter(reward => reward.reward_type === 'membership')
          .reduce((total, reward) => total + reward.reward_value, 0);

        // Calculate single wash progress
        const singleWashRewards = rewards.filter(reward => reward.reward_type === 'single_wash');
        const totalSingleWashCount = singleWashRewards.reduce((total, reward) => total + reward.count_at_time, 0);
        const currentSingleWashCount = Math.min(totalSingleWashCount, 50); // Assuming 50 is the target

        // Calculate membership progress
        const membershipRewards = rewards.filter(reward => reward.reward_type === 'membership');
        const totalMembershipCount = membershipRewards.length;

        return {
          lifetimeRewards,
          singleWashProgress: {
            current: currentSingleWashCount,
            total: 50,
            reward: '$3 for 50 washes',
            wonToday: `$${singleWashToday} won today`
          },
          membershipProgress: {
            reward: '$5 for each membership',
            description: 'Sell any membership.',
            wonToday: `$${membershipToday} won today`
          }
        };
      }),
      tap(summary => this.summarySubject.next(summary)),
      catchError(error => {
        console.error('Error calculating rewards summary:', error);
        const defaultSummary = this.getDefaultSummary();
        this.summarySubject.next(defaultSummary);
        return throwError(() => error);
      })
    );
  }

  // Get formatted rewards history for table display
  getRewardsHistory(filters: RewardsFilters = {}): Observable<{ history: RewardsHistoryItem[], pagination: RewardsPagination }> {
    return this.getRewards(filters).pipe(
      map(response => {
        if (!response.status || !response.data) {
          return { history: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
        }

        const rewards = response.data.data;
        const pagination = response.data.pagination;
        const groupedRewards = this.groupRewardsByDate(rewards);
        const history = this.formatRewardsHistory(groupedRewards);
        
        return { history, pagination };
      }),
      catchError(error => {
        console.error('Error formatting rewards history:', error);
        return throwError(() => error);
      })
    );
  }

  // Get current rewards data
  getCurrentRewards(): RewardRecord[] {
    return this.rewardsSubject.value;
  }

  // Get current summary
  getCurrentSummary(): RewardsSummary | null {
    return this.summarySubject.value;
  }

  // Check if data is loading
  isLoading(): boolean {
    return this.loadingSubject.value;
  }

  // Clear all data
  clearRewardsData(): void {
    this.rewardsSubject.next([]);
    this.summarySubject.next(null);
  }

  // Private helper methods
  private getDefaultSummary(): RewardsSummary {
    return {
      lifetimeRewards: 0,
      singleWashProgress: {
        current: 0,
        total: 50,
        reward: '$3 for 50 washes',
        wonToday: '$0 won today'
      },
      membershipProgress: {
        reward: '$5 for each membership',
        description: 'Sell any membership.',
        wonToday: '$0 won today'
      }
    };
  }

  private groupRewardsByDate(rewards: RewardRecord[]): Map<string, RewardRecord[]> {
    const grouped = new Map<string, RewardRecord[]>();
    
    rewards.forEach(reward => {
      const date = new Date(reward.created_at).toISOString().split('T')[0];
      const formattedDate = this.formatDateForDisplay(date);
      
      if (!grouped.has(formattedDate)) {
        grouped.set(formattedDate, []);
      }
      grouped.get(formattedDate)!.push(reward);
    });

    return grouped;
  }

  private formatRewardsHistory(groupedRewards: Map<string, RewardRecord[]>): RewardsHistoryItem[] {
    const historyItems: RewardsHistoryItem[] = [];
    
    groupedRewards.forEach((rewards, date) => {
      const singleWashRewards = rewards.filter(r => r.reward_type === 'single_wash');
      const membershipRewards = rewards.filter(r => r.reward_type === 'membership');
      
      const singleWashCount = singleWashRewards.reduce((total, r) => total + r.count_at_time, 0);
      const singleWashValue = singleWashRewards.reduce((total, r) => total + r.reward_value, 0);
      
      const membershipCount = membershipRewards.length;
      const membershipValue = membershipRewards.reduce((total, r) => total + r.reward_value, 0);
      
      const totalValue = singleWashValue + membershipValue;
      
      historyItems.push({
        date,
        singleWashReward: `Count: ${singleWashCount} | Reward: $${singleWashValue}`,
        membershipReward: `Count: ${membershipCount} | Reward: $${membershipValue}`,
        totalRewards: `$${totalValue}`
      });
    });

    // Sort by date (newest first)
    return historyItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  private formatDateForDisplay(dateString: string): string {
    const date = new Date(dateString);
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${day} ${month}, ${year}`;
  }
}
