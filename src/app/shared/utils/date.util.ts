/**
 * Utility functions for date handling
 */

/**
 * Converts a Date object or date string to ISO 8601 format (YYYY-MM-DD)
 * @param date - Date object or date string
 * @returns Formatted date string in YYYY-MM-DD format
 */
export function formatDateToISO(date: Date | string | null | undefined): string {
  if (!date) return '';
  
  if (date instanceof Date) {
    return date.toISOString().split('T')[0];
  }
  
  // If it's already a string, try to parse it and format
  try {
    const parsedDate = new Date(date);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate.toISOString().split('T')[0];
    }
  } catch (error) {
    console.warn('Invalid date format:', date);
  }
  
  return String(date);
}

/**
 * Converts a date string to a Date object
 * @param dateString - Date string in various formats
 * @returns Date object or null if invalid
 */
export function parseDateString(dateString: string | null | undefined): Date | null {
  if (!dateString) return null;
  
  try {
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
  } catch (error) {
    console.warn('Invalid date string:', dateString);
    return null;
  }
}
