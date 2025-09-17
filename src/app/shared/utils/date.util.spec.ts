import { formatDateToISO, parseDateString } from './date.util';

describe('Date Utils', () => {
  describe('formatDateToISO', () => {
    it('should format Date object to ISO 8601 format', () => {
      const date = new Date('2024-01-15T10:30:00Z');
      const result = formatDateToISO(date);
      expect(result).toBe('2024-01-15');
    });

    it('should handle date string and convert to ISO format', () => {
      const dateString = '2024-01-15T10:30:00Z';
      const result = formatDateToISO(dateString);
      expect(result).toBe('2024-01-15');
    });

    it('should handle null input', () => {
      const result = formatDateToISO(null);
      expect(result).toBe('');
    });

    it('should handle undefined input', () => {
      const result = formatDateToISO(undefined);
      expect(result).toBe('');
    });

    it('should handle invalid date string', () => {
      const invalidDate = 'invalid-date';
      const result = formatDateToISO(invalidDate);
      expect(result).toBe('invalid-date');
    });

    it('should handle empty string', () => {
      const result = formatDateToISO('');
      expect(result).toBe('');
    });

    it('should handle date with timezone', () => {
      const date = new Date('2024-12-25T15:30:00.000Z');
      const result = formatDateToISO(date);
      expect(result).toBe('2024-12-25');
    });
  });

  describe('parseDateString', () => {
    it('should parse valid date string to Date object', () => {
      const dateString = '2024-01-15T10:30:00Z';
      const result = parseDateString(dateString);
      expect(result).toBeInstanceOf(Date);
      expect(result?.toISOString().split('T')[0]).toBe('2024-01-15');
    });

    it('should return null for invalid date string', () => {
      const invalidDate = 'invalid-date';
      const result = parseDateString(invalidDate);
      expect(result).toBeNull();
    });

    it('should return null for null input', () => {
      const result = parseDateString(null);
      expect(result).toBeNull();
    });

    it('should return null for undefined input', () => {
      const result = parseDateString(undefined);
      expect(result).toBeNull();
    });

    it('should return null for empty string', () => {
      const result = parseDateString('');
      expect(result).toBeNull();
    });

    it('should handle ISO date string', () => {
      const dateString = '2024-01-15';
      const result = parseDateString(dateString);
      expect(result).toBeInstanceOf(Date);
      expect(result?.toISOString().split('T')[0]).toBe('2024-01-15');
    });
  });
});
