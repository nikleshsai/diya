import { CalendarClock } from 'lucide-react';
import { DAILY_MAX_CAPACITY } from '../data/mockAdminData';
import type { ProductionDaySlot } from '../types/admin';

export function ProductionPage({ schedule }: { schedule: ProductionDaySlot[] }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/80">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-[#722F43]" />
          <span>
            <strong>Boutique Capacity Rule (Demo):</strong> Maximum{' '}
            <strong>{DAILY_MAX_CAPACITY} blouses</strong> per production day. Full days roll orders
            to the next available working day.
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {schedule.map((day) => {
          const remaining = Math.max(0, day.maxCapacity - day.usedSlots);
          const isFull = !day.isHoliday && day.usedSlots >= day.maxCapacity;
          return (
            <article
              key={day.dateIso}
              className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-editorial text-[22px] font-normal text-[#28231F] sm:text-[26px]">
                  {day.displayDate}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] uppercase ${
                    day.isHoliday
                      ? 'bg-[#E8DCC8] text-[#7c5f32]'
                      : isFull
                        ? 'bg-[#722F43]/12 text-[#722F43]'
                        : 'bg-[#087A55]/10 text-[#087A55]'
                  }`}
                >
                  {day.isHoliday ? 'Holiday' : isFull ? 'Full' : `${remaining} Open`}
                </span>
              </div>

              {day.isHoliday ? (
                <p className="mt-4 rounded-xl border border-dashed border-[#D9C7AD] bg-[#F8F5EF] p-4 text-center text-xs text-[#28231F]/65">
                  {day.holidayLabel}
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  {[0, 1, 2].map((idx) => {
                    const ref = day.assignedOrders[idx];
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                          ref
                            ? 'border-[#722F43]/25 bg-[#722F43]/8 text-[#722F43]'
                            : 'border-dashed border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/50'
                        }`}
                      >
                        <span>Slot {idx + 1}</span>
                        <span className="font-mono font-semibold">{ref ?? 'Available'}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
