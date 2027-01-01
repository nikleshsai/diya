import type { ProductConfig, ProductionDayBooking, ProductionEstimate } from '../types/boutique';

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(iso: string): string {
  const d = parseIsoDate(iso);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isWorkingDay(date: Date, workingDays: number[], holidaySet: Set<string>): boolean {
  const iso = toIsoDate(date);
  if (holidaySet.has(iso)) return false;
  return workingDays.includes(date.getDay());
}

/**
 * Calculates estimated completion and delivery dates using:
 * - Product-specific minimumWorkingDays
 * - Boutique dailyProductionCapacity (max 3 orders per production day)
 * - Working days schedule & configured holidayDates
 * - Separate shipping duration after production completion
 */
export function calculateProductionEstimate(
  product: ProductConfig,
  queue: ProductionDayBooking[],
  referenceDateIso: string
): ProductionEstimate {
  const holidaySet = new Set(product.holidayDates);
  const bookingMap = new Map<string, ProductionDayBooking>();
  for (const b of queue) {
    bookingMap.set(b.date, b);
  }

  const skippedHolidays: string[] = [];
  const startCursor = parseIsoDate(referenceDateIso);

  // Move to the earliest working day with an open slot (< dailyProductionCapacity)
  let guard = 0;
  let daysDelayedDueToQueue = 0;
  let foundStartDay: Date | null = null;
  let slotsOccupiedOnStartDay = 0;

  while (guard < 120) {
    const iso = toIsoDate(startCursor);
    const working = isWorkingDay(startCursor, product.workingDays, holidaySet);

    if (!working) {
      if (holidaySet.has(iso) && !skippedHolidays.includes(iso)) {
        skippedHolidays.push(iso);
      }
      startCursor.setDate(startCursor.getDate() + 1);
      guard++;
      continue;
    }

    const existing = bookingMap.get(iso);
    const booked = existing?.bookedSlots ?? 0;

    if (booked < product.dailyProductionCapacity) {
      foundStartDay = new Date(startCursor);
      slotsOccupiedOnStartDay = booked;
      break;
    }

    // Daily capacity (3/3) reached — roll over to next available production day
    daysDelayedDueToQueue++;
    startCursor.setDate(startCursor.getDate() + 1);
    guard++;
  }

  if (!foundStartDay) {
    foundStartDay = parseIsoDate(referenceDateIso);
  }

  const queueStartDate = toIsoDate(foundStartDay);
  const assignedSlotNumber = Math.min(slotsOccupiedOnStartDay + 1, product.dailyProductionCapacity);

  // Count product-specific minimumWorkingDays starting from queueStartDate
  const workCursor = new Date(foundStartDay);
  let countedWorkingDays = 1; // queueStartDate is working day 1

  while (countedWorkingDays < product.minimumWorkingDays && guard < 240) {
    workCursor.setDate(workCursor.getDate() + 1);
    const iso = toIsoDate(workCursor);
    if (isWorkingDay(workCursor, product.workingDays, holidaySet)) {
      countedWorkingDays++;
    } else if (holidaySet.has(iso) && !skippedHolidays.includes(iso)) {
      skippedHolidays.push(iso);
    }
    guard++;
  }

  const estimatedCompletionDate = toIsoDate(workCursor);

  // Calculate shipping separately after production completes
  const shipCursor = new Date(workCursor);
  shipCursor.setDate(shipCursor.getDate() + product.estimatedShippingDays);
  const estimatedDeliveryDate = toIsoDate(shipCursor);

  const notes =
    daysDelayedDueToQueue > 0
      ? `Next ${daysDelayedDueToQueue} production ${daysDelayedDueToQueue === 1 ? 'day is' : 'days are'} at full ${product.dailyProductionCapacity}/${product.dailyProductionCapacity} boutique capacity; your order enters Slot ${assignedSlotNumber} of ${product.dailyProductionCapacity} on ${formatDisplayDate(queueStartDate)}.`
      : `Slot ${assignedSlotNumber} of ${product.dailyProductionCapacity} is currently open on ${formatDisplayDate(queueStartDate)}.`;

  return {
    isDemoData: true,
    referenceDate: referenceDateIso,
    designNumber: product.designNumber,
    minimumWorkingDays: product.minimumWorkingDays,
    dailyProductionCapacity: product.dailyProductionCapacity,
    queueStartDate,
    assignedSlotNumber,
    slotsOccupiedOnStartDay,
    daysDelayedDueToQueue,
    estimatedCompletionDate,
    estimatedShippingDays: product.estimatedShippingDays,
    estimatedDeliveryDate,
    skippedHolidays,
    notes,
  };
}
