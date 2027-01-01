import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  Hammer,
  Info,
  Sparkles,
} from 'lucide-react';
import { DesignMonogram, StatusBadge } from './StatusBadge';
import type {
  AariDesignRecord,
  AdminSectionId,
  CollectionRecord,
  OrderRecord,
  ProductionDaySlot,
} from '../types/admin';

interface DashboardOverviewProps {
  designs: AariDesignRecord[];
  collections: CollectionRecord[];
  orders: OrderRecord[];
  schedule: ProductionDaySlot[];
  isLiveConnected?: boolean;
  onNavigate: (section: AdminSectionId) => void;
}

export function DashboardOverview({
  designs,
  collections,
  orders,
  schedule,
  isLiveConnected = false,
  onNavigate,
}: DashboardOverviewProps) {
  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const inProgressCount = orders.filter((o) => o.status === 'In Progress').length;
  const completedCount = orders.filter((o) => o.status === 'Completed').length;

  const todaySlot = schedule[0];
  const remainingToday = todaySlot ? Math.max(0, todaySlot.maxCapacity - todaySlot.usedSlots) : 0;
  const recentDesigns = designs.slice(0, 5);
  const recentOrders = orders.slice(0, 5);

  const summaryCards = [
    {
      label: 'Total Aari Designs',
      value: String(designs.length),
      sub: 'Design-based inventory',
      icon: Sparkles,
      accent: 'text-[#722F43]',
      bg: 'bg-[#722F43]/10',
      target: 'inventory' as AdminSectionId,
    },
    {
      label: 'Total Collections',
      value: String(collections.length),
      sub: '500 future slots',
      icon: FolderKanban,
      accent: 'text-[#B08D57]',
      bg: 'bg-[#B08D57]/15',
      target: 'collections' as AdminSectionId,
    },
    {
      label: 'Pending Orders',
      value: String(pendingCount),
      sub: 'Awaiting frame start',
      icon: Clock,
      accent: 'text-[#7c5f32]',
      bg: 'bg-[#E8DCC8]/80',
      target: 'orders' as AdminSectionId,
    },
    {
      label: 'Orders In Progress',
      value: String(inProgressCount),
      sub: 'Active on Aari frames',
      icon: Hammer,
      accent: 'text-[#722F43]',
      bg: 'bg-[#722F43]/10',
      target: 'orders' as AdminSectionId,
    },
    {
      label: 'Completed Orders',
      value: String(completedCount),
      sub: 'Ready for pickup / dispatch',
      icon: CheckCircle2,
      accent: 'text-[#087A55]',
      bg: 'bg-[#087A55]/10',
      target: 'orders' as AdminSectionId,
    },
    {
      label: "Today's Capacity",
      value: todaySlot ? `${todaySlot.usedSlots} / ${todaySlot.maxCapacity}` : '0 / 3',
      sub: `${remainingToday} slot${remainingToday === 1 ? '' : 's'} remaining`,
      icon: CalendarClock,
      accent: 'text-[#722F43]',
      bg: 'bg-[#E8DCC8]/75',
      target: 'production' as AdminSectionId,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Demo Notice Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/45 px-4 py-3 text-xs text-[#28231F]/85">
        <div className="flex items-center gap-2.5">
          <Info className="h-4 w-4 shrink-0 text-[#722F43]" />
          <span>
            {isLiveConnected ? (
              <>
                <strong className="text-[#087A55]">Live Boutique Data Connected:</strong> Showing
                real-time designs, orders, customers, and production slots from Supabase.
              </>
            ) : (
              <>
                <strong>Demonstration Data Only:</strong> Figures, design records, orders, and
                capacity slots shown below are mock frontend data awaiting backend integration.
              </>
            )}
          </span>
        </div>
        <span className="rounded-full border border-[#B08D57]/50 bg-[#F8F5EF] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#722F43]">
          {isLiveConnected ? 'Live Supabase' : 'Admin Foundation'}
        </span>
      </div>

      {/* Summary KPI Cards */}
      <section aria-label="Dashboard summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="group flex cursor-pointer items-start justify-between rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#B08D57] hover:shadow-md"
            >
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
                  {card.label}
                </p>
                <p className="font-editorial mt-2 text-[34px] font-normal leading-none text-[#28231F] sm:text-[40px]">
                  {card.value}
                </p>
                <p className="mt-2 text-[14px] text-[#28231F]/65">{card.sub}</p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.bg} ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Split: Inventory Overview + Production Overview */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Inventory Overview */}
        <section className="overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7AD]/60 bg-[#E8DCC8]/25 px-5 py-4">
            <div>
              <h2 className="font-editorial text-[24px] font-normal text-[#28231F] sm:text-[28px]">
                Aari Design Inventory Preview
              </h2>
              <p className="text-[14px] text-[#28231F]/65">
                {isLiveConnected
                  ? 'Live boutique designs · Tracked individually, not as blouse stock'
                  : 'Recently added designs (demo records) · Designs are tracked individually, not as blouse stock'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#722F43]/30 bg-[#F8F5EF] px-4 py-2 text-[13px] font-medium text-[#722F43] transition-colors hover:bg-[#722F43] hover:text-[#F8F5EF]"
            >
              <span>Open Full Inventory</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#D9C7AD]/45">
            {recentDesigns.map((design) => (
              <div
                key={design.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#F8F5EF]/70"
              >
                <div className="flex items-center gap-3.5">
                  {design.imageDataUrl ? (
                    <img
                      src={design.imageDataUrl}
                      alt={`Design ${design.designNumber}`}
                      className="h-10 w-10 shrink-0 rounded-xl border border-[#B08D57]/45 object-cover"
                    />
                  ) : (
                    <DesignMonogram
                      designNumber={design.designNumber}
                      accentHex={design.accentHex}
                      size="sm"
                    />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#28231F]">
                      Design No. {design.designNumber}
                    </p>
                    <p className="text-xs text-[#28231F]/65">
                      {design.title} · {design.collectionName} · ₹
                      {design.basePriceInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-[#28231F]/60 sm:inline">
                    Min. {design.minimumWorkingDays} working days
                  </span>
                  <StatusBadge status={design.availability} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Production Overview */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs xl:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-[#D9C7AD]/60 bg-[#E8DCC8]/25 px-5 py-4">
            <div>
              <h2 className="font-editorial text-[24px] font-normal text-[#28231F] sm:text-[28px]">
                Production Overview
              </h2>
              <p className="text-[14px] text-[#28231F]/65">
                {isLiveConnected
                  ? 'Max 3 blouses per production day (live queue)'
                  : 'Max 3 blouses per production day (mock schedule)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('production')}
              className="cursor-pointer text-[13px] font-medium text-[#722F43] hover:underline"
            >
              Schedule
            </button>
          </div>

          <div className="flex-1 space-y-4 p-5">
            {todaySlot && (
              <div className="rounded-xl border border-[#B08D57]/40 bg-[#F8F5EF] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
                    {todaySlot.displayDate.startsWith('Today')
                      ? todaySlot.displayDate
                      : `Today · ${todaySlot.displayDate}`}
                  </span>
                  <span className="font-semibold text-[#722F43]">
                    {todaySlot.usedSlots} / {todaySlot.maxCapacity} Used
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((slotIdx) => {
                    const orderRef = todaySlot.assignedOrders[slotIdx];
                    return (
                      <div
                        key={slotIdx}
                        className={`rounded-lg border px-2 py-2.5 text-center text-[11px] font-medium ${
                          orderRef
                            ? 'border-[#722F43]/30 bg-[#722F43]/10 text-[#722F43]'
                            : 'border-dashed border-[#B08D57]/55 bg-white text-[#28231F]/55'
                        }`}
                      >
                        {orderRef ?? 'Open Slot'}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[11px] text-[#28231F]/65">
                  {remainingToday} production {remainingToday === 1 ? 'slot' : 'slots'} remaining today.
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#28231F]/60">
                Upcoming Scheduled Work
              </p>
              {schedule.slice(1, 5).map((day) => {
                const ratio = (day.usedSlots / day.maxCapacity) * 100;
                return (
                  <div
                    key={day.dateIso}
                    className="rounded-xl border border-[#D9C7AD]/65 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#28231F]">{day.displayDate}</span>
                      <span className="text-[11px] text-[#28231F]/70">
                        {day.isHoliday
                          ? day.holidayLabel
                          : `${day.usedSlots}/${day.maxCapacity} slots`}
                      </span>
                    </div>
                    {!day.isHoliday && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8DCC8]">
                        <div
                          className={`h-full rounded-full ${
                            day.usedSlots >= day.maxCapacity ? 'bg-[#722F43]' : 'bg-[#B08D57]'
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Orders Overview */}
      <section className="overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7AD]/60 bg-[#E8DCC8]/25 px-5 py-4">
          <div>
            <h2 className="font-editorial text-[24px] font-normal text-[#28231F] sm:text-[28px]">
              Recent Orders (Demo Data)
            </h2>
            <p className="text-[14px] text-[#28231F]/65">
              Sample boutique orders showing design reference and production progress
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-4 py-2 text-[13px] font-medium text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43]"
          >
            <span>View All Orders</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#D9C7AD]/60 bg-[#F8F5EF] text-[10px] font-semibold tracking-[0.16em] uppercase text-[#28231F]/60">
              <tr>
                <th className="px-5 py-3">Order Ref</th>
                <th className="px-5 py-3">Customer Ref</th>
                <th className="px-5 py-3">Aari Design</th>
                <th className="px-5 py-3">Order Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Expected Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9C7AD]/45">
              {recentOrders.map((order) => (
                <tr key={order.orderRef} className="transition-colors hover:bg-[#F8F5EF]/70">
                  <td className="px-5 py-3.5 font-mono font-semibold text-[#722F43]">
                    {order.orderRef}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-[#28231F]">{order.customerRef}</span>
                    <span className="ml-1.5 text-[#28231F]/55">{order.customerName}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-semibold text-[#28231F]">No. {order.designNumber}</span>
                    <span className="ml-2 inline-flex items-center gap-1 text-[#28231F]/65">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: order.selectedColorHex }}
                      />
                      {order.selectedColorName}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[#28231F]/75">{order.orderDate}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-3.5 font-medium text-[#28231F]">
                    {order.expectedCompletionDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
