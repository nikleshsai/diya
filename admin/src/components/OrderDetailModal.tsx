import { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  History,
  IndianRupee,
  ReceiptIndianRupee,
  X,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import type { OrderProductionStatus, OrderRecord } from '../types/admin';

interface OrderDetailModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onUpdateDueDate: (orderRef: string, newDate: string, reason: string) => void;
  onUpdateAmount: (orderRef: string, additionalChargesInr: number, reason: string) => void;
  onUpdateStatus: (orderRef: string, status: OrderProductionStatus) => void;
}

type ModalTab = 'manage' | 'history' | 'receipt';

export function OrderDetailModal({
  order,
  onClose,
  onUpdateDueDate,
  onUpdateAmount,
  onUpdateStatus,
}: OrderDetailModalProps) {
  const [tab, setTab] = useState<ModalTab>('manage');
  const [dueDateInput, setDueDateInput] = useState('');
  const [dueDateReason, setDueDateReason] = useState('');
  const [chargesInput, setChargesInput] = useState('0');
  const [amountReason, setAmountReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!order) return;
    setTab('manage');
    setDueDateInput(order.expectedCompletionDate);
    setDueDateReason('');
    setChargesInput(String(order.additionalChargesInr));
    setAmountReason('');
    setFeedback(null);
    setError(null);
  }, [order]);

  if (!order) return null;

  const dueDateChanged = order.expectedCompletionDate !== order.originalExpectedCompletionDate;
  const parsedCharges = Number(chargesInput || 0);
  const previewTotal = order.originalDesignPriceInr + (Number.isFinite(parsedCharges) ? parsedCharges : 0);

  const showSuccess = (msg: string) => {
    setError(null);
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleSaveDueDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueDateInput) {
      setError('Please select a valid due date.');
      return;
    }
    if (dueDateInput === order.expectedCompletionDate) {
      setError('Select a different date from the current due date to save a change.');
      return;
    }
    onUpdateDueDate(order.orderRef, dueDateInput, dueDateReason.trim());
    setDueDateReason('');
    showSuccess(`Due date updated to ${dueDateInput}.`);
  };

  const handleSaveAmount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsedCharges)) {
      setError('Please enter a valid adjustment amount in ₹.');
      return;
    }
    const newTotal = order.originalDesignPriceInr + Math.round(parsedCharges);
    if (newTotal < 0) {
      setError('Updated total cannot be negative.');
      return;
    }
    if (Math.round(parsedCharges) === order.additionalChargesInr) {
      setError('Enter a different adjustment amount to save a change.');
      return;
    }
    onUpdateAmount(order.orderRef, Math.round(parsedCharges), amountReason.trim());
    setAmountReason('');
    showSuccess(`Order total updated to ₹${newTotal.toLocaleString('en-IN')}.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="absolute inset-0 bg-[#28231F]/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Manage order ${order.orderRef}`}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.75rem] border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7AD]/75 bg-[#E8DCC8]/40 px-6 py-4">
          <div>
            <p className="font-mono text-xs font-semibold text-[#722F43]">
              {order.orderRef} · {order.customerRef}
            </p>
            <h2 className="font-editorial text-[26px] font-normal text-[#28231F]">
              Order Management · Design No. {order.designNumber}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-[#D9C7AD]/60 bg-white text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('manage')}
            className={`flex cursor-pointer items-center justify-center gap-2 border-b-2 py-3 transition-colors ${
              tab === 'manage'
                ? 'border-[#722F43] text-[#722F43]'
                : 'border-transparent text-[#28231F]/60 hover:text-[#28231F]'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>Due Date &amp; Amount</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex cursor-pointer items-center justify-center gap-2 border-b-2 py-3 transition-colors ${
              tab === 'history'
                ? 'border-[#722F43] text-[#722F43]'
                : 'border-transparent text-[#28231F]/60 hover:text-[#28231F]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Change History ({order.changeHistory.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('receipt')}
            className={`flex cursor-pointer items-center justify-center gap-2 border-b-2 py-3 transition-colors ${
              tab === 'receipt'
                ? 'border-[#722F43] text-[#722F43]'
                : 'border-transparent text-[#28231F]/60 hover:text-[#28231F]'
            }`}
          >
            <ReceiptIndianRupee className="h-3.5 w-3.5" />
            <span>Receipt Preview</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2.5 text-xs font-medium text-[#9B111E]"
            >
              {error}
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2 rounded-xl border border-[#087A55]/30 bg-[#087A55]/10 px-4 py-2.5 text-xs font-medium text-[#174A36]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#087A55]" />
              <span>{feedback}</span>
            </div>
          )}

          {tab === 'manage' && (
            <div className="space-y-5">
              {/* Summary Row */}
              <div className="grid gap-3 rounded-2xl border border-[#D9C7AD] bg-white p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/55">
                    Customer &amp; Shade
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#28231F]">{order.customerName}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#28231F]/75">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: order.selectedColorHex }}
                    />
                    {order.selectedColorName}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/55">
                    Due Date Status
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#722F43]">
                    {order.expectedCompletionDate}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#28231F]/60">
                    Original est.: {order.originalExpectedCompletionDate}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/55">
                    Production Status
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge status={order.status} />
                  </div>
                  <select
                    value={order.status}
                    onChange={(e) =>
                      onUpdateStatus(order.orderRef, e.target.value as OrderProductionStatus)
                    }
                    aria-label="Update production status"
                    className="mt-2 w-full rounded-lg border border-[#D9C7AD] bg-[#F8F5EF] px-2.5 py-1 text-xs text-[#28231F]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              {/* Due Date Editor */}
              <form
                onSubmit={handleSaveDueDate}
                className="rounded-2xl border border-[#D9C7AD] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-[22px] font-normal text-[#28231F]">
                      Order Due Date Management
                    </h3>
                    <p className="text-xs text-[#28231F]/65">
                      Original estimated date:{' '}
                      <strong>{order.originalExpectedCompletionDate}</strong>
                      {dueDateChanged && (
                        <span className="ml-2 rounded-full bg-[#722F43]/10 px-2 py-0.5 text-[10px] font-semibold text-[#722F43]">
                          Updated to {order.expectedCompletionDate}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edit-due-date"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      New Expected Completion Date
                    </label>
                    <input
                      id="edit-due-date"
                      type="date"
                      value={dueDateInput}
                      onChange={(e) => setDueDateInput(e.target.value)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="due-date-reason"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Reason for Change (Optional)
                    </label>
                    <input
                      id="due-date-reason"
                      type="text"
                      value={dueDateReason}
                      onChange={(e) => setDueDateReason(e.target.value)}
                      placeholder="e.g., Bridal function moved earlier"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[#722F43] px-5 py-2 text-[13px] font-medium text-[#F8F5EF] hover:bg-[#5c2435]"
                  >
                    Save Due Date
                  </button>
                </div>
              </form>

              {/* Amount Editor */}
              <form
                onSubmit={handleSaveAmount}
                className="rounded-2xl border border-[#D9C7AD] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-[22px] font-normal text-[#28231F]">
                      Order Amount &amp; Adjustments
                    </h3>
                    <p className="text-xs text-[#28231F]/65">
                      Original design price:{' '}
                      <strong>₹{order.originalDesignPriceInr.toLocaleString('en-IN')}</strong> ·
                      Current total: <strong className="text-[#722F43]">₹{order.amountInr.toLocaleString('en-IN')}</strong>
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#E8DCC8]/60 px-3 py-1 text-xs font-semibold text-[#722F43]">
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span>Preview Total: ₹{previewTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edit-additional-charges"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Additional Charges / Adjustment (₹)
                    </label>
                    <input
                      id="edit-additional-charges"
                      type="number"
                      step={50}
                      value={chargesInput}
                      onChange={(e) => setChargesInput(e.target.value)}
                      placeholder="e.g., 500 or -200"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="amount-reason"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Reason for Amount Change (Optional)
                    </label>
                    <input
                      id="amount-reason"
                      type="text"
                      value={amountReason}
                      onChange={(e) => setAmountReason(e.target.value)}
                      placeholder="e.g., Custom stone tassels added"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[#722F43] px-5 py-2 text-[13px] font-medium text-[#F8F5EF] hover:bg-[#5c2435]"
                  >
                    Save Order Amount
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {order.changeHistory.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#B08D57]/55 bg-white p-10 text-center">
                  <History className="mx-auto h-6 w-6 text-[#B08D57]" />
                  <p className="font-editorial mt-3 text-[24px] font-normal text-[#28231F]">
                    No Changes Recorded Yet
                  </p>
                  <p className="mt-1 text-xs text-[#28231F]/65">
                    Updates to due dates, amounts, or status will appear here in chronological order.
                  </p>
                </div>
              ) : (
                order.changeHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[#D9C7AD] bg-white p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#722F43]">
                        {entry.actionDescription} ({entry.field})
                      </span>
                      <span className="font-mono text-[11px] text-[#28231F]/55">
                        {entry.changedAt}
                      </span>
                    </div>
                    <p className="mt-2 text-[#28231F]">
                      <span className="line-through text-[#28231F]/55">{entry.previousValue}</span>
                      <span className="mx-2 text-[#B08D57]">→</span>
                      <strong className="text-[#087A55]">{entry.updatedValue}</strong>
                    </p>
                    {entry.reason && (
                      <p className="mt-1.5 text-[#28231F]/70">
                        <strong>Reason:</strong> {entry.reason}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'receipt' && (
            <div className="mx-auto max-w-[340px] rounded-2xl border border-dashed border-[#B08D57]/60 bg-white p-5 text-[#28231F] shadow-xs">
              <div className="border-b border-dashed border-[#D9C7AD] pb-3 text-center">
                <p className="font-editorial text-[24px] font-normal tracking-[0.14em] uppercase">
                  DIYA BOUTIQUE
                </p>
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
                  Admin Billing &amp; Receipt Preview
                </p>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-[#D9C7AD] py-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Order Ref</span>
                  <span className="font-mono font-semibold text-[#722F43]">{order.orderRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Customer Ref</span>
                  <span className="font-mono">{order.customerRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Order Date</span>
                  <span>{order.orderDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Aari Design</span>
                  <span className="font-semibold">No. {order.designNumber} ({order.selectedColorName})</span>
                </div>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-[#D9C7AD] py-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Original Estimate</span>
                  <span>{order.originalExpectedCompletionDate}</span>
                </div>
                <div className="flex justify-between font-semibold text-[#722F43]">
                  <span>Latest Due Date</span>
                  <span>{order.expectedCompletionDate}</span>
                </div>
              </div>

              <div className="space-y-1.5 py-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Original Design Price</span>
                  <span>₹{order.originalDesignPriceInr.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#28231F]/65">Adjustments / Extras</span>
                  <span>
                    {order.additionalChargesInr >= 0 ? '+' : ''}₹
                    {order.additionalChargesInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-dashed border-[#D9C7AD] pt-2">
                  <span className="font-semibold uppercase text-[#28231F]/70">Total Amount</span>
                  <span className="font-editorial text-[26px] font-normal text-[#722F43]">
                    ₹{order.amountInr.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-center text-[10px] leading-relaxed text-[#28231F]/55">
                Demo receipt preview reflecting latest Admin updates. Not connected to thermal
                hardware or backend sync.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
