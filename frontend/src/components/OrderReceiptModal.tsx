import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Printer,
  Smartphone,
  X,
} from 'lucide-react';
import { generateDemoQrMatrix } from '../utils/qrCode';
import { formatDisplayDate } from '../engine/productionScheduler';
import type { DemoOrder } from '../types/boutique';

interface OrderReceiptModalProps {
  order: DemoOrder | null;
  onClose: () => void;
  onOpenArtisanView: (orderRef: string) => void;
}

export function OrderReceiptModal({
  order,
  onClose,
  onOpenArtisanView,
}: OrderReceiptModalProps) {
  useEffect(() => {
    if (!order) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [order, onClose]);

  const qrMatrix = useMemo(
    () => (order ? generateDemoQrMatrix(order.qrPayload) : []),
    [order]
  );

  const primaryItem = order?.items[0];
  const orderDateDisplay = order
    ? new Date(order.createdAtIso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <AnimatePresence>
      {order && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#28231F]/50 backdrop-blur-xs print:hidden"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Order Confirmation and Receipt Preview"
            className="fixed inset-4 z-50 mx-auto flex max-w-lg flex-col overflow-hidden rounded-[2rem] border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[92dvh] sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2 print:static print:max-h-none print:max-w-[340px] print:rounded-none print:border-none print:shadow-none"
          >
            {/* Header bar */}
            <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 bg-[#E8DCC8]/45 px-6 py-4 print:hidden">
              <div className="flex items-center gap-2.5 text-[#174A36]">
                <CheckCircle2 className="h-5 w-5 text-[#087A55]" />
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-[#28231F]">
                    Demo Order Confirmed
                  </h2>
                  <p className="text-[11px] tracking-[0.12em] uppercase text-[#722F43]">
                    Thermal Receipt Preview
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close receipt preview"
                className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Thermal-Style Receipt Paper */}
            <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7 print:overflow-visible print:p-0">
              <div
                id="printable-receipt"
                className="mx-auto max-w-[340px] rounded-2xl border border-dashed border-[#B08D57]/60 bg-white p-5 text-[#28231F] shadow-sm print:border-none print:p-0 print:shadow-none"
              >
                {/* Boutique Header */}
                <div className="border-b border-dashed border-[#D9C7AD] pb-4 text-center">
                  <p className="font-editorial text-2xl font-semibold tracking-[0.18em] uppercase text-[#28231F]">
                    DIYA BOUTIQUE
                  </p>
                  <p className="text-[10px] font-medium tracking-[0.24em] uppercase text-[#B08D57]">
                    Vellore Atelier · Tamil Nadu
                  </p>
                  <p className="font-editorial mt-1 text-xs italic text-[#722F43]">
                    &ldquo;Crafted with Tradition. Designed for You.&rdquo;
                  </p>
                </div>

                {/* Order Meta */}
                <div className="space-y-1.5 border-b border-dashed border-[#D9C7AD] py-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#28231F]/65">Order Ref</span>
                    <span className="font-mono font-semibold text-[#722F43]">{order.orderRef}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#28231F]/65">Order Date</span>
                    <span>{orderDateDisplay}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#28231F]/65">Customer Ref</span>
                    <span className="font-mono">{order.customerRef}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#28231F]/65">Payment Status</span>
                    <span className="font-medium text-[#722F43]">Pending (Demo)</span>
                  </div>
                </div>

                {/* Design Item Details */}
                <div className="space-y-3 border-b border-dashed border-[#D9C7AD] py-3.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-[#D9C7AD] bg-[#E8DCC8]/40">
                        <img
                          src={item.previewDataUrl ?? '/assets/design-7356-master.webp'}
                          alt={`${item.productName} Design ${item.designNumber}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex-1 text-xs">
                        <p className="font-semibold text-[#28231F]">
                          Design No. {item.designNumber}
                        </p>
                        <p className="text-[#28231F]/75">{item.productName}</p>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#28231F]/80">
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: item.selectedColor.hex }}
                          />
                          <span>{item.selectedColor.name}</span>
                          <span>· Size {item.size}</span>
                          <span>× {item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {primaryItem && (
                    <div className="rounded-lg bg-[#F8F5EF] p-2.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[#28231F]/65">Est. Completion</span>
                        <span className="font-semibold text-[#28231F]">
                          {formatDisplayDate(order.estimatedCompletionDate)}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-between">
                        <span className="text-[#28231F]/65">Est. Delivery</span>
                        <span className="font-semibold text-[#722F43]">
                          {formatDisplayDate(order.estimatedDeliveryDate)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Total */}
                <div className="flex items-center justify-between border-b border-dashed border-[#D9C7AD] py-3">
                  <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#28231F]/70">
                    Estimated Total
                  </span>
                  <span className="font-editorial text-2xl font-semibold text-[#28231F]">
                    ₹{order.subtotalInr.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Safe Demo QR Code (contains only safe reference URL — no private customer info) */}
                <div className="pt-4 text-center">
                  <div className="mx-auto inline-block rounded-xl border border-[#D9C7AD] bg-white p-2.5">
                    <svg
                      viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                      className="h-28 w-28"
                      role="img"
                      aria-label={`Demo QR code for order ${order.orderRef}`}
                    >
                      {qrMatrix.map((row, r) =>
                        row.map((cell, c) =>
                          cell ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c}
                              y={r}
                              width={1}
                              height={1}
                              fill="#28231F"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-[#28231F]/65">{order.qrPayload}</p>
                  <p className="mt-2 text-[10px] leading-relaxed text-[#28231F]/55">
                    Frontend demo receipt only — no real printer, database, payment gateway, or
                    signed backend QR system is connected yet. Private customer details are excluded
                    from the QR payload.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col gap-2.5 border-t border-[#D9C7AD]/70 bg-[#E8DCC8]/40 px-6 py-4 sm:flex-row print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-4 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43]"
              >
                <Printer className="h-4 w-4" />
                <span>Print Preview</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenArtisanView(order.orderRef)}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#722F43] px-4 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
              >
                <Smartphone className="h-4 w-4" />
                <span>Artisan View</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
