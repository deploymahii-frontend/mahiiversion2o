import { describe, expect, it } from 'vitest';
import { formatINR, formatIndianDate, normalizeIndianPhone } from './formatters';

describe('Indian localization formatters', () => {
  it('formats paise into INR cleanly', () => {
    expect(formatINR(15000)).toBe('₹150');
    expect(formatINR(15050, true)).toBe('₹150.50');
    expect(formatINR(10000000)).toBe('₹1,00,000');
  });

  it('formats dates as DD-MM-YYYY in Asia/Kolkata', () => {
    expect(formatIndianDate('2026-12-11T05:30:00.000Z')).toBe('11-12-2026');
  });

  it('normalizes valid Indian mobile numbers to +91XXXXXXXXXX', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('+919876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('1234567890')).toBeNull();
  });
});
