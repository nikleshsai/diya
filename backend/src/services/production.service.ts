export const DEFAULT_DAILY_PRODUCTION_CAPACITY = 3;
export const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5, 6]; // Mon-Sat (0 = Sun)

export interface ProductionScheduleConfig {
  dailyCapacity: number;
  workingDays: number[];
  holidayDates: string[];
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d);
}

export function isBoutiqueWorkingDay(
  isoDate: string,
  workingDays: number[] = DEFAULT_WORKING_DAYS,
  holidayDates: string[] = []
): boolean {
  if (holidayDates.includes(isoDate)) return false;
  const day = new Date(`${isoDate}T00:00:00.000Z`).getUTCDay();
  return workingDays.includes(day);
}

/**
 * Calculates the next available production start date (respecting daily capacity,
 * total pieces in the order, working days, and holidays) and computes the expected
 * completion date by advancing `minimumWorkDuration` working days.
 */
export function calculateExpectedCompletion(
  minimumWorkDuration: number,
  scheduledCountsByDate: Map<string, number>,
  fromIsoDate: string = toIsoDate(new Date()),
  piecesCount = 1,
  config: ProductionScheduleConfig = {
    dailyCapacity: DEFAULT_DAILY_PRODUCTION_CAPACITY,
    workingDays: DEFAULT_WORKING_DAYS,
    holidayDates: [],
  }
): { scheduledStartDate: string; expectedCompletionDate: string } {
  const capacity = Math.max(1, config.dailyCapacity);
  const neededSlots = Math.max(1, Math.min(piecesCount, capacity));
  let slotDate = fromIsoDate;

  for (let guard = 0; guard < 365; guard++) {
    if (isBoutiqueWorkingDay(slotDate, config.workingDays, config.holidayDates)) {
      const used = scheduledCountsByDate.get(slotDate) ?? 0;
      if (used + neededSlots <= capacity) {
        break;
      }
    }
    slotDate = addDays(slotDate, 1);
  }

  let cursor = slotDate;
  let remainingWorkDays = Math.max(1, minimumWorkDuration);
  while (remainingWorkDays > 0) {
    cursor = addDays(cursor, 1);
    if (isBoutiqueWorkingDay(cursor, config.workingDays, config.holidayDates)) {
      remainingWorkDays -= 1;
    }
  }

  return {
    scheduledStartDate: slotDate,
    expectedCompletionDate: cursor,
  };
}
