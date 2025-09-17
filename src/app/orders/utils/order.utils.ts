import { Order } from '../models/order.models';

/**
 * Utility functions for order-related operations
 */
export class OrderUtils {
  
  /**
   * Check if an order is a membership order
   */
  static isMembershipOrder(order: Order): boolean {
    return order.washType?.toLowerCase().includes('membership') || 
           order.washType?.toLowerCase().includes('monthly') ||
           order.washType?.toLowerCase().includes('unlimited');
  }

  /**
   * Check if an order is a single wash order
   */
  static isSingleWashOrder(order: Order): boolean {
    return order.washType?.toLowerCase().includes('single wash');
  }

  /**
   * Get transaction type from order
   */
  static getTransactionType(order: Order): 'Single' | 'Membership' {
    if (order.transactionType) {
      return order.transactionType as 'Single' | 'Membership';
    }
    
    return this.isMembershipOrder(order) ? 'Membership' : 'Single';
  }

  /**
   * Format price based on transaction type
   */
  static formatPrice(order: Order): string {
    if (!order.price) return '';
    
    if (this.isMembershipOrder(order)) {
      return `${order.price}/month`;
    }
    return order.price;
  }

  /**
   * Get order status color class
   */
  static getStatusColorClass(order: Order): string {
    return `status-${order.status.color}`;
  }

  /**
   * Check if order can be cancelled
   */
  static canBeCancelled(order: Order): boolean {
    const nonCancellableStatuses = ['completed', 'cancelled'];
    return !nonCancellableStatuses.includes(order.status.value.toLowerCase());
  }

  /**
   * Check if order is active (scheduled or in progress)
   */
  static isActiveOrder(order: Order): boolean {
    const activeStatuses = ['scheduled', 'in_progress'];
    return activeStatuses.includes(order.status.value.toLowerCase());
  }

  /**
   * Check if order is completed
   */
  static isCompletedOrder(order: Order): boolean {
    return order.status.value.toLowerCase() === 'completed';
  }

  /**
   * Check if order is pending
   */
  static isPendingOrder(order: Order): boolean {
    return order.status.value.toLowerCase() === 'pending';
  }

  /**
   * Generate a unique barcode for order (if not present)
   */
  static generateBarcode(order: Order): string {
    return order.barCode || `BC-${order.orderId}-${order.id.slice(-6)}`;
  }

  /**
   * Parse and validate phone number
   */
  static formatPhoneNumber(phone: string): string {
    // Remove all non-numeric characters
    const cleaned = phone.replace(/\D/g, '');
    
    // Format as (XXX) XXX-XXXX if US number
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    
    // Return original if not standard format
    return phone;
  }

  /**
   * Calculate days since order was placed
   */
  static getDaysSinceOrder(order: Order): number {
    try {
      const orderDate = new Date(order.dateTime.replace(',', ''));
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - orderDate.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get order summary for display
   */
  static getOrderSummary(order: Order): string {
    const type = this.getTransactionType(order);
    const vehicle = order.vehicleInfo || 'Unknown Vehicle';
    return `${type} - ${vehicle}`;
  }

  /**
   * Extract vehicle name from vehicleInfo (removes license plate part)
   */
  static getVehicleName(order: Order): string {
    if (!order.vehicleInfo) return 'Unknown Vehicle';
    
    const vehicleInfo = order.vehicleInfo;
    const parenIndex = vehicleInfo.indexOf('(');
    
    if (parenIndex !== -1) {
      return vehicleInfo.substring(0, parenIndex).trim();
    }
    
    return vehicleInfo;
  }

  /**
   * Get VIN number with fallback
   */
  static getVinNumber(order: Order): string {
    return order.vinNumber || 'Not Available';
  }

  /**
   * Get family plan vehicle status
   */
  static getFamilyPlanStatus(order: Order): string {
    if (order.isFamilyPlanVehicle !== undefined) {
      return order.isFamilyPlanVehicle ? 'Yes' : 'No';
    }
    return 'Not Specified';
  }

  /**
   * Check if vehicle has VIN number
   */
  static hasVinNumber(order: Order): boolean {
    return !!order.vinNumber;
  }

  /**
   * Generate vehicle display string
   */
  static getVehicleDisplayString(order: Order): string {
    const name = this.getVehicleName(order);
    const plate = order.licensePlate;
    return plate ? `${name} (${plate})` : name;
  }
}
