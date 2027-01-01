import { useMemo, useState } from 'react';
import { CalendarClock, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { OrderDetailModal } from './OrderDetailModal';
import { StatusBadge } from './StatusBadge';
import type { OrderProductionStatus, OrderRecord } from '../types/admin';

interface OrdersPageProps {
  orders: OrderRecord[];
  onUpdateOrderStatus: (orderRef: string, nextStatus: OrderProductionStatus) => void;
  onUpdateOrderDueDate: (orderRef: string, newDate: string, reason: string) => void;
  onUpdateOrderAmount: (orderRef: string, additionalChargesInr: number, reason: string) => void;
}

export function OrdersPage({
  orders,
  onUpdateOrderStatus,
  onUpdateOrderDueDate,
  onUpdateOrderAmount,
}: OrdersPageProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderProductionStatus>('all');
  const [selectedOrderRef, setSelectedOrderRef] = useState<string | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.orderRef === selectedOrderRef) ?? null,
    [orders, selectedOrderRef]
  );

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        o.orderRef.toLowerCase().includes(q) ||
        o.customerRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.designNumber.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [orders, query, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/80">
        <strong>Order Due Date &amp; Amount Management (Demo):</strong> Click{' '}
        <strong>Manage</strong> on any order to update its expected completion date, adjust charges,
        review change history, or preview the updated receipt. Stored locally in browser state only.
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D9C7AD]/85 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B08D57]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ref, customer, or design..."
            aria-label="Search orders"
            className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] py-2.5 pl-10 pr-4 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'Pending', 'In Progress', 'Completed'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`cursor-pointer rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-[#722F43] bg-[#722F43] text-[#F8F5EF]'
                    : 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/80 hover:border-[#B08D57]'
                }`}
              >
                {status === 'all' ? 'All Orders' : status}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#B08D57]/55 bg-white p-12 text-center">
          <ShoppingBag className="h-7 w-7 text-[#B08D57]" />
          <p className="font-editorial mt-3 text-[24px] font-normal text-[#28231F] sm:text-[28px]">
            No Matching Orders
          </p>
          <p className="mt-1 text-[14px] text-[#28231F]/65">
            Adjust your search or status filter to view sample orders.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-xs">
              <thead className="border-b border-[#D9C7AD]/60 bg-[#F8F5EF] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
                <tr>
                  <th className="px-5 py-3">Order Ref</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Aari Design &amp; Colour</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3">Total (₹)</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C7AD]/45">
                {filtered.map((order) => {
                  const dueUpdated =
                    order.expectedCompletionDate !== order.originalExpectedCompletionDate;
                  return (
                    <tr key={order.orderRef} className="hover:bg-[#F8F5EF]/70">
                      <td className="px-5 py-3.5 font-mono font-semibold text-[#722F43]">
                        {order.orderRef}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-[13px] font-medium text-[#28231F]">
                          {order.customerName}
                        </p>
                        <p className="font-mono text-[11px] text-[#28231F]/55">
                          {order.customerRef}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-[#28231F]">No. {order.designNumber}</span>
                        <span className="ml-2 inline-flex items-center gap-1 text-[#28231F]/70">
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: order.selectedColorHex }}
                          />
                          {order.selectedColorName}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 font-medium text-[#28231F]">
                          <CalendarClock className="h-3.5 w-3.5 text-[#B08D57]" />
                          <span>{order.expectedCompletionDate}</span>
                        </div>
                        {dueUpdated && (
                          <span className="text-[10px] text-[#722F43]">
                            Orig: {order.originalExpectedCompletionDate}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-[13px] font-semibold text-[#28231F]">
                          ₹{order.amountInr.toLocaleString('en-IN')}
                        </span>
                        {order.additionalChargesInr !== 0 && (
                          <span className="block text-[10px] text-[#722F43]">
                            {order.additionalChargesInr > 0 ? '+' : ''}₹
                            {order.additionalChargesInr.toLocaleString('en-IN')} adj.
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderRef(order.orderRef)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-3.5 py-1.5 text-xs font-medium text-[#722F43] transition-colors hover:border-[#722F43] hover:bg-[#722F43] hover:text-[#F8F5EF]"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrderRef(null)}
        onUpdateDueDate={onUpdateOrderDueDate}
        onUpdateAmount={onUpdateOrderAmount}
        onUpdateStatus={onUpdateOrderStatus}
      />
    </div>
  );
}
