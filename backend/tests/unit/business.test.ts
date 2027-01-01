import { describe, expect, it } from 'vitest';
import { SEED_COLORS, COLOR_FAMILIES } from '../../src/data/seedData';
import { hasPermission } from '../../src/middleware/auth.middleware';
import { calculateInvoiceBalance } from '../../src/services/billing.service';
import { isValidOrderStatusTransition } from '../../src/services/order.service';
import { calculateExpectedCompletion } from '../../src/services/production.service';
import { validateImageUpload } from '../../src/services/storage.service';
import { hexCodeSchema } from '../../src/validators/color.validator';
import { phoneSchema } from '../../src/validators/customer.validator';

describe('Master 100-Shade Colour Library Invariants', () => {
  it('contains exactly 100 unique active shades across 14 families with valid HEX', () => {
    expect(SEED_COLORS).toHaveLength(100);
    expect(COLOR_FAMILIES).toHaveLength(14);

    const names = new Set(SEED_COLORS.map((c) => c.name.toLowerCase()));
    const hexes = new Set(SEED_COLORS.map((c) => c.hex_code.toUpperCase()));
    expect(names.size).toBe(100);
    expect(hexes.size).toBe(100);

    for (const shade of SEED_COLORS) {
      expect(shade.is_active).toBe(true);
      expect(hexCodeSchema.safeParse(shade.hex_code).success).toBe(true);
    }
  });

  it('rejects invalid HEX codes', () => {
    expect(hexCodeSchema.safeParse('722F43').success).toBe(false);
    expect(hexCodeSchema.safeParse('#GGGGGG').success).toBe(false);
    expect(hexCodeSchema.safeParse('#722f43').data).toBe('#722F43');
  });
});

describe('Production Scheduling (3-Piece Daily Limit & Working Days)', () => {
  it('rolls over to next working day when 3 slots are occupied and skips Sundays', () => {
    // 2026-12-24 is Thursday; 2026-12-27 is Sunday
    const counts = new Map([['2026-12-24', 3]]);
    const res = calculateExpectedCompletion(6, counts, '2026-12-24', 1);
    expect(res.scheduledStartDate).toBe('2026-12-25');
    expect(res.expectedCompletionDate).toBe('2027-01-01');
  });

  it('accounts for multi-piece orders against daily capacity', () => {
    // 2026-12-24 has 2 pieces booked -> a 2-piece order cannot fit (2 + 2 > 3)
    const counts = new Map([['2026-12-24', 2]]);
    const res = calculateExpectedCompletion(3, counts, '2026-12-24', 2);
    expect(res.scheduledStartDate).toBe('2026-12-25');
  });
});

describe('Billing & Partial Payment Calculations', () => {
  it('computes unpaid, partial, and paid balances accurately', () => {
    expect(calculateInvoiceBalance(6850, [])).toEqual({
      paidAmountInr: 0,
      outstandingBalanceInr: 6850,
      derivedStatus: 'unpaid',
    });

    expect(calculateInvoiceBalance(6850, [{ amount_inr: 2500 }])).toEqual({
      paidAmountInr: 2500,
      outstandingBalanceInr: 4350,
      derivedStatus: 'partial',
    });

    expect(
      calculateInvoiceBalance(6850, [{ amount_inr: 2500 }, { amount_inr: 4350 }])
    ).toEqual({
      paidAmountInr: 6850,
      outstandingBalanceInr: 0,
      derivedStatus: 'paid',
    });
  });
});

describe('Order Status Transitions, RBAC, Phone & Upload Validation', () => {
  it('enforces valid order status transitions', () => {
    expect(isValidOrderStatusTransition('pending', 'confirmed')).toBe(true);
    expect(isValidOrderStatusTransition('in_progress', 'completed')).toBe(true);
    expect(isValidOrderStatusTransition('completed', 'pending')).toBe(false);
    expect(isValidOrderStatusTransition('cancelled', 'in_progress')).toBe(false);
  });

  it('evaluates RBAC wildcard and resource permissions', () => {
    expect(hasPermission(['*'], 'orders:delete')).toBe(true);
    expect(hasPermission(['designs:*'], 'designs:update')).toBe(true);
    expect(hasPermission(['orders:read'], 'orders:update')).toBe(false);
  });

  it('normalizes and validates customer phone numbers', () => {
    expect(phoneSchema.parse('+91 98765-43210')).toBe('+919876543210');
    expect(phoneSchema.safeParse('12345').success).toBe(false);
  });

  it('validates image upload MIME type and size', () => {
    expect(() =>
      validateImageUpload({ mimetype: 'image/webp', size: 1024, originalname: 'a.webp' })
    ).not.toThrow();
    expect(() =>
      validateImageUpload({ mimetype: 'application/pdf', size: 1024, originalname: 'a.pdf' })
    ).toThrow();
  });
});
