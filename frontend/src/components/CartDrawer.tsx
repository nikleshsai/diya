import { motion, AnimatePresence } from 'framer-motion';
import { CalendarClock, Minus, Plus, ShoppingBag, Smartphone, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types/boutique';
import { formatDisplayDate } from '../engine/productionScheduler';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onNavigateProduct: () => void;
  onProceedToCheckout: () => void;
  onOpenArtisanView: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onNavigateProduct,
  onProceedToCheckout,
  onOpenArtisanView,
}: CartDrawerProps) {
  const subtotal = items.reduce((sum, item) => sum + item.priceInr * item.quantity, 0);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#28231F]/40 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[#D9C7AD] bg-[#F8F5EF] shadow-2xl"
            aria-label="Shopping Bag"
          >
            <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#722F43]" />
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#28231F]">
                    Atelier Bag
                  </h2>
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#28231F]/60">
                    Bespoke Order Summary (Demo)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full p-2 text-[#28231F]/70 transition-colors hover:bg-[#E8DCC8] hover:text-[#28231F]"
                aria-label="Close shopping bag"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#D9C7AD] bg-[#E8DCC8]/40">
                    <ShoppingBag className="h-7 w-7 text-[#B08D57]" />
                  </div>
                  <p className="font-editorial text-2xl text-[#28231F]">Your Atelier Bag is empty</p>
                  <p className="mt-2 max-w-xs text-sm text-[#28231F]/65">
                    Explore Design 7356 and preview your preferred silk colour across 15 curated shades.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateProduct();
                    }}
                    className="mt-6 cursor-pointer rounded-full bg-[#722F43] px-6 py-3 text-xs font-medium tracking-[0.18em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
                  >
                    Customise Design 7356
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArtisanView();
                    }}
                    className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#B08D57]/55 bg-[#F8F5EF] px-5 py-2.5 text-[11px] font-medium tracking-[0.15em] uppercase text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43]"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Artisan Order View (Demo)</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#D9C7AD]/80 bg-[#F8F5EF] p-4 shadow-xs"
                    >
                      <div className="flex gap-4">
                        <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#D9C7AD] bg-[#E8DCC8]/40">
                          {item.previewDataUrl ? (
                            <img
                              src={item.previewDataUrl}
                              alt={`${item.productName} in ${item.selectedColor.name}`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <img
                              src="/assets/design-7356-master.webp"
                              alt={item.productName}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B08D57]">
                                Design No. {item.designNumber}
                              </span>
                              <h3 className="font-editorial text-lg font-semibold text-[#28231F]">
                                {item.productName}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-full p-1.5 text-[#28231F]/45 transition-colors hover:text-[#722F43]"
                              aria-label={`Remove ${item.productName} (${item.selectedColor.name})`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#28231F]/80">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C7AD] bg-[#E8DCC8]/45 px-2.5 py-0.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: item.selectedColor.hex }}
                              />
                              {item.selectedColor.name}
                            </span>
                            <span className="rounded-full border border-[#D9C7AD] px-2.5 py-0.5">
                              Size {item.size}
                            </span>
                          </div>

                          <p className="mt-1.5 text-[11px] text-[#28231F]/65">
                            {item.measurementMode}
                          </p>

                          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#722F43]">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#B08D57]" />
                            <span>
                              Est. delivery {formatDisplayDate(item.estimatedDeliveryDate)}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-full border border-[#D9C7AD]">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.id, -1)}
                                className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center text-[#28231F]/70 hover:text-[#722F43]"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.id, 1)}
                                className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center text-[#28231F]/70 hover:text-[#722F43]"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="text-sm font-semibold text-[#28231F]">
                              ₹{(item.priceInr * item.quantity).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#D9C7AD] bg-[#E8DCC8]/40 px-6 py-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#28231F]/75">Estimated Bespoke Total</span>
                  <span className="font-editorial text-2xl font-semibold text-[#28231F]">
                    ₹{subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#28231F]/60">
                  Demo checkout preview — final payment &amp; measurements are confirmed in Phase 2.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onProceedToCheckout();
                  }}
                  className="mt-4 w-full cursor-pointer rounded-full bg-[#722F43] py-3.5 text-xs font-semibold tracking-[0.2em] uppercase text-[#F8F5EF] transition-all hover:bg-[#5b2434] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                >
                  Proceed to Review &amp; Confirm
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenArtisanView();
                  }}
                  className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#B08D57]/55 bg-[#F8F5EF] py-2.5 text-[11px] font-medium tracking-[0.16em] uppercase text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43]"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Artisan Order View (Demo)</span>
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
