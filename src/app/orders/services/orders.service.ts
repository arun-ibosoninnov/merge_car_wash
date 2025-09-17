import { Injectable } from '@angular/core';
import { Observable, throwError, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { ApiService } from '../../services/api.service';
import { 
  ApiOrder, 
  ApiOrderResponse, 
  Order, 
  OrderStatus, 
  OrderStats,
  WashType,
  StatusFilters,
  WashTypeFilters,
  OrderPaginationParams,
  OrderSearchOptions 
} from '../models/order.models';

@Injectable({
  providedIn: 'root'
})
export class OrdersService {
  private readonly orderEndpoints = [
    'order/get-all-by-user',
    'order/list',
    'order/get-all',
    'orders'
  ];

  private readonly orderStatuses: OrderStatus[] = [
    { label: 'Completed', value: 'completed', color: 'green' },
    { label: 'In Progress', value: 'in_progress', color: 'blue' },
    { label: 'Scheduled', value: 'scheduled', color: 'gray' },
    { label: 'Cancelled', value: 'cancelled', color: 'red' }
  ];

  private readonly washTypes: WashType[] = [
    { label: 'Monthly Membership', value: 'monthly_membership', color: 'purple' },
    { label: 'Single Wash', value: 'single_wash', color: 'orange' }
  ];

  constructor(private apiService: ApiService) {}

  /**
   * Load orders from the API with pagination and search
   */
  loadOrders(page: number = 1, limit: number = 10, searchTerm: string = ''): Observable<{orders: Order[], totalItems: number}> {
    return this.tryEndpoints(this.orderEndpoints, page, limit, searchTerm);
  }

  /**
   * Try multiple endpoints until one succeeds
   */
  private tryEndpoints(endpoints: string[], page: number = 1, limit: number = 10, searchTerm: string = ''): Observable<{orders: Order[], totalItems: number}> {
    if (endpoints.length === 0) {
      return throwError(() => new Error('All endpoints failed'));
    }

    const [currentEndpoint, ...remainingEndpoints] = endpoints;
    
    // Build query parameters
    const params = new URLSearchParams();
    params.set('page', page.toString());
    params.set('limit', limit.toString());
    if (searchTerm) {
      params.set('search', searchTerm);
    }
    
    const endpointWithParams = `${currentEndpoint}?${params.toString()}`;

    return this.apiService.get(endpointWithParams).pipe(
      map((response: any) => {
        console.log('API Response for page', page, ':', response);
        
        if (response.status && response.data) {
          // Handle new API structure with nested orders
          if (response.data.orders && Array.isArray(response.data.orders)) {
            const orders = this.mapApiOrdersToOrders(response.data.orders);
            // Get total from pagination or data.totalOrders
            let totalItems = response.pagination?.total || response.data.totalOrders || orders.length;
            
            console.log('Total items calculated (nested orders):', totalItems, 'from response fields:', {
              paginationTotal: response.pagination?.total,
              dataTotalOrders: response.data.totalOrders,
              ordersLength: orders.length
            });
            return { orders, totalItems: parseInt(totalItems) };
          }
          
          // Handle old API structure (direct array)
          if (Array.isArray(response.data)) {
            const orders = this.mapApiOrdersToOrders(response.data);
            let totalItems = response.total || response.totalItems || response.count || response.total_count || response.data.length || orders.length;
            
            // If we're using pagination but API doesn't return total, estimate it
            if (page > 1 && totalItems === orders.length) {
              // This might be the last page, so estimate total
              totalItems = (page - 1) * limit + orders.length;
            }
            
            console.log('Total items calculated (array):', totalItems);
            return { orders, totalItems };
          }
        }
        
        console.error('Unexpected response format:', response);
        throw new Error('Invalid response format');
      }),
      catchError((error) => {
        console.error('API Error for endpoint:', currentEndpoint, error);
        if (remainingEndpoints.length > 0) {
          return this.tryEndpoints(remainingEndpoints, page, limit, searchTerm);
        }
        return throwError(() => error);
      })
    );
  }

  /**
   * Map API orders to display format
   */
  private mapApiOrdersToOrders(apiOrders: ApiOrder[]): Order[] {
    return apiOrders.map(apiOrder => ({
      id: apiOrder.id,
      customerId: apiOrder.customer_id,
      orderId: apiOrder.order_id,
      status: this.mapOrderStatus(apiOrder.order_status, apiOrder.payment_status),
      dateTime: this.formatDateTime(apiOrder.appointment_time),
      customerName: apiOrder.customer_name,
      washType: this.formatWashType(apiOrder.wash_type),
      email: apiOrder.customer_email,
      phone: apiOrder.customer_contact,
      price: `$${apiOrder.final_price}`,
      listPrice: `$${apiOrder.list_price}`,
      voucherCode: apiOrder.voucher_code || undefined,
      discount: `$${apiOrder.discount || '0.00'}`,
      source: apiOrder.source || 'Way.com',
      vehicleInfo: `${apiOrder.make} ${apiOrder.model} (${apiOrder.license_plate})`,
      barCode: apiOrder.id,
      licensePlate: apiOrder.license_plate
    }));
  }

  /**
   * Map API status to display status
   */
  private mapOrderStatus(orderStatus: string, paymentStatus: string): OrderStatus {
    if (orderStatus === 'pending') {
      return { label: 'Pending', value: 'pending', color: 'gray' };
    } else if (orderStatus === 'scheduled') {
      return { label: 'Scheduled', value: 'scheduled', color: 'blue' };
    } else if (orderStatus === 'completed') {
      return { label: 'Completed', value: 'completed', color: 'green' };
    } else if (orderStatus === 'cancelled') {
      return { label: 'Cancelled', value: 'cancelled', color: 'red' };
    } else if (orderStatus === 'in_progress') {
      return { label: 'In Progress', value: 'in_progress', color: 'blue' };
    } else {
      // Default fallback
      return { label: 'Pending', value: 'pending', color: 'gray' };
    }
  }

  /**
   * Format API datetime string
   */
  private formatDateTime(dateTimeString: string): string {
    const date = new Date(dateTimeString);
    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    };
    return date.toLocaleDateString('en-US', options);
  }

  /**
   * Format wash type for display
   */
  private formatWashType(washType: string): string {
    switch (washType) {
      case 'single_wash':
        return 'Single Wash';
      case 'monthly_membership':
        return 'Monthly Membership';
      default:
        return washType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  }



  /**
   * Calculate order statistics
   */
  calculateOrderStats(orders: Order[]): OrderStats[] {
    const totalRevenue = orders.reduce((sum, order) => {
      const price = parseFloat(order.price.replace('$', ''));
      return sum + price;
    }, 0);

    const completedOrders = orders.filter(order => order.status.value === 'completed').length;
    const pendingOrders = orders.filter(order => order.status.value === 'pending').length;
    const activeOrders = orders.filter(order => 
      order.status.value === 'scheduled' || order.status.value === 'in_progress'
    ).length;

    return [
      {
        title: 'Total Revenue',
        value: `$${totalRevenue.toFixed(2)}`,
        icon: '/assets/images/doc.png',
        color: 'green'
      },
      {
        title: 'Active Orders',
        value: activeOrders,
        icon: '/assets/images/doc.png',
        color: 'blue'
      },
      {
        title: 'Completed Orders',
        value: completedOrders,
        icon: '/assets/images/doc.png',
        color: 'purple'
      },
      {
        title: 'Pending Orders',
        value: pendingOrders,
        icon: '/assets/images/doc.png',
        color: 'orange'
      }
    ];
  }

  /**
   * Filter orders based on search term
   */
  filterOrdersBySearch(orders: Order[], searchTerm: string, options: OrderSearchOptions = {}): Order[] {
    if (!searchTerm.trim()) {
      return orders;
    }

    const term = searchTerm.toLowerCase().trim();
    const searchOptions = {
      customerName: true,
      email: true,
      phone: true,
      voucherCode: true,
      orderId: true,
      barCode: true,
      licensePlate: true,
      ...options
    };

    return orders.filter(order => {
      if (searchOptions.customerName && order.customerName.toLowerCase().includes(term)) {
        return true;
      }
      if (searchOptions.email && order.email.toLowerCase().includes(term)) {
        return true;
      }
      if (searchOptions.phone && order.phone.toLowerCase().includes(term)) {
        return true;
      }
      if (searchOptions.voucherCode && order.voucherCode && order.voucherCode.toLowerCase().includes(term)) {
        return true;
      }
      if (searchOptions.orderId && order.orderId.toLowerCase().includes(term)) {
        return true;
      }
      if (searchOptions.barCode && order.barCode && order.barCode.toLowerCase().includes(term)) {
        return true;
      }
      if (searchOptions.licensePlate && order.licensePlate && order.licensePlate.toLowerCase().includes(term)) {
        return true;
      }
      return false;
    });
  }

  /**
   * Filter orders by status
   */
  filterOrdersByStatus(orders: Order[], statusFilters: StatusFilters): Order[] {
    const hasStatusFilter = Object.values(statusFilters).some(filter => filter);
    
    if (!hasStatusFilter) {
      return orders;
    }

    return orders.filter(order => {
      const statusValue = order.status.value.toLowerCase();
      
      if (statusFilters.completed && statusValue === 'completed') return true;
      if (statusFilters.inProgress && statusValue === 'in_progress') return true;
      if (statusFilters.scheduled && statusValue === 'scheduled') return true;
      if (statusFilters.cancelled && statusValue === 'cancelled') return true;
      if (statusFilters.pending && statusValue === 'pending') return true;
      
      return false;
    });
  }

  /**
   * Filter orders by wash type
   */
  filterOrdersByWashType(orders: Order[], washTypeFilters: WashTypeFilters): Order[] {
    const hasWashTypeFilter = Object.values(washTypeFilters).some(filter => filter);
    
    if (!hasWashTypeFilter) {
      return orders;
    }

    return orders.filter(order => {
      const washTypeValue = order.washType.toLowerCase();
      
      if (washTypeFilters.singleWash && washTypeValue === 'single wash') return true;
      if (washTypeFilters.unlimitedWash && washTypeValue === 'monthly membership') return true;
      
      return false;
    });
  }

  /**
   * Sort orders by order ID
   */
  sortOrdersByOrderId(orders: Order[], direction: 'asc' | 'desc' = 'asc'): Order[] {
    return [...orders].sort((a, b) => {
      const numA = parseInt(a.orderId.replace(/[^0-9]/g, ''), 10) || 0;
      const numB = parseInt(b.orderId.replace(/[^0-9]/g, ''), 10) || 0;
      
      return direction === 'asc' ? numA - numB : numB - numA;
    });
  }

  /**
   * Sort orders by date time
   */
  sortOrdersByDateTime(orders: Order[], direction: 'asc' | 'desc' = 'asc'): Order[] {
    return [...orders].sort((a, b) => {
      const parseFormattedDate = (dateStr: string): Date => {
        try {
          const cleanStr = dateStr.replace(',', '');
          return new Date(cleanStr);
        } catch (error) {
          return new Date(0);
        }
      };
      
      const dateA = parseFormattedDate(a.dateTime);
      const dateB = parseFormattedDate(b.dateTime);
      
      return direction === 'asc' 
        ? dateA.getTime() - dateB.getTime()
        : dateB.getTime() - dateA.getTime();
    });
  }

  /**
   * Paginate orders
   */
  paginateOrders(orders: Order[], page: number, limit: number): Order[] {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    return orders.slice(startIndex, endIndex);
  }

  /**
   * Get total pages for pagination
   */
  getTotalPages(totalItems: number, itemsPerPage: number): number {
    return Math.ceil(totalItems / itemsPerPage);
  }

  /**
   * Get pagination info string
   */
  getPaginationInfo(currentPage: number, itemsPerPage: number, totalItems: number): string {
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);
    return `Items ${startItem} - ${endItem} of ${totalItems}`;
  }

  /**
   * Get CSS class for order status
   */
  getStatusClass(status: OrderStatus): string {
    return `status-${status.color}`;
  }

  /**
   * Get CSS class for wash type
   */
  getWashTypeClass(washType: string): string {
    const type = this.washTypes.find(t => t.label === washType);
    return type ? `wash-type-${type.color}` : '';
  }

  /**
   * Get available order statuses
   */
  getOrderStatuses(): OrderStatus[] {
    return [...this.orderStatuses];
  }

  /**
   * Get available wash types
   */
  getWashTypes(): WashType[] {
    return [...this.washTypes];
  }

  /**
   * Cancel an order
   */
  cancelOrder(orderId: string, reason?: string): Observable<any> {
    const payload = {
      order_id: orderId,
      reason: reason || 'Cancelled by admin'
    };
    
    return this.apiService.post('order/cancel', payload);
  }

  /**
   * Get order details by ID
   */
  getOrderById(orderId: string): Observable<Order> {
    return this.apiService.get(`order/${orderId}`).pipe(
      map((response: any) => {
        if (response.status && response.data) {
          return this.mapApiOrdersToOrders([response.data])[0];
        }
        throw new Error('Order not found');
      })
    );
  }
}
