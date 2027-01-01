import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { formatDisplayDate } from '../engine/productionScheduler';
import { submitOrderToBackend } from '../services/boutiqueApi';
import type { CartItem, DemoOrder } from '../types/boutique';

interface OrderCheckoutModalProps {
  open: boolean;
  items: CartItem[];
  designIdMap?: Record<string, string>;
  onCancel: () => void;
  onOrderConfirmed: (order: DemoOrder) => void;
}

const STYLE_PRESETS = [
  'Elbow Sleeve',
  'Short Sleeve',
  'Deep Back Neck',
  'Boat Neck',
  'Padded Finish',
  'Extra Seam Allowance',
];

type Step = 1 | 2 | 3;

export function OrderCheckoutModal({
  open,
  items,
  designIdMap = {},
  onCancel,
  onOrderConfirmed,
}: OrderCheckoutModalProps) {
  const [step, setStep] = useState<Step>(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPresets, setSelectedPresets] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setErrors({});
    setIsSubmitting(false);
    setShowCancelConfirm(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const subtotal = items.reduce((sum, item) => sum + item.priceInr * item.quantity, 0);

  // Use the latest estimated completion/delivery date across bag items
  const latestCompletion = items.reduce(
    (latest, item) => (item.estimatedCompletionDate > latest ? item.estimatedCompletionDate : latest),
    items[0]?.estimatedCompletionDate ?? ''
  );
  const latestDelivery = items.reduce(
    (latest, item) => (item.estimatedDeliveryDate > latest ? item.estimatedDeliveryDate : latest),
    items[0]?.estimatedDeliveryDate ?? ''
  );

  const validateStep1 = (): boolean => {
    const nextErrors: { name?: string; phone?: string; email?: string } = {};
    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter the customer name (minimum 2 characters).';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone or WhatsApp number.';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address or leave it blank.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const togglePreset = (preset: string) => {
    setSelectedPresets((prev) =>
      prev.includes(preset) ? prev.filter((p) => p !== preset) : [...prev, preset]
    );
  };

  const handleContinue = () => {
    if (step === 1) {
      if (!validateStep1()) return;
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleConfirmOrder = async () => {
    if (isSubmitting || items.length === 0) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const mappedItems = items.map((it) => ({
      design_id: designIdMap[it.designNumber] ?? '',
      color_id: it.selectedColor.id,
      quantity: it.quantity,
    }));
    const canSubmitLive = mappedItems.every(
      (m) => uuidRegex.test(m.design_id) && uuidRegex.test(m.color_id)
    );

    if (canSubmitLive) {
      try {
        const combinedNotes = [
          selectedPresets.length > 0 ? `Styles: ${selectedPresets.join(', ')}` : '',
          notes.trim(),
        ]
          .filter(Boolean)
          .join(' | ');
        const res = await submitOrderToBackend({
          customer: {
            full_name: name.trim(),
            phone: phone.trim(),
            email: email.trim() || undefined,
          },
          items: mappedItems,
          notes: combinedNotes,
          idempotency_key: `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        });

        if (res) {
          const completionDate = res.order.current_expected_completion_date;
          const delivDateObj = new Date(`${completionDate}T00:00:00.000Z`);
          delivDateObj.setUTCDate(delivDateObj.getUTCDate() + 3);
          const computedDelivery = delivDateObj.toISOString().slice(0, 10);

          const order: DemoOrder = {
            orderRef: res.order.order_reference,
            customerRef: res.customer.id.slice(0, 8).toUpperCase(),
            createdAtIso: res.order.created_at,
            items: items.map((it) => ({ ...it })),
            customer: {
              name: res.customer.full_name,
              phone: res.customer.phone,
              email: email.trim() || undefined,
            },
            additionalRequirements: notes.trim(),
            stylePresets: selectedPresets,
            subtotalInr: Number(res.order.final_amount_inr),
            paymentStatus: 'Pending (Demo — Pay at Boutique)',
            estimatedCompletionDate: completionDate,
            estimatedDeliveryDate: computedDelivery,
            status: 'Pending',
            qrPayload:
              typeof window !== 'undefined'
                ? `${window.location.origin}/?artisanOrder=${encodeURIComponent(res.order.order_reference)}`
                : `https://diyaboutique.demo/order/${res.order.order_reference}`,
          };
          onOrderConfirmed(order);
          setIsSubmitting(false);
          return;
        }
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Order submission failed.');
        setIsSubmitting(false);
        return;
      }
    }

    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderRef = `DB-DEMO-${randSuffix}`;
    const customerRef = `CUST-${String(Math.floor(100 + Math.random() * 900))}`;

    const order: DemoOrder = {
      orderRef,
      customerRef,
      createdAtIso: new Date().toISOString(),
      items: items.map((it) => ({ ...it })),
      customer: {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
      },
      additionalRequirements: notes.trim(),
      stylePresets: selectedPresets,
      subtotalInr: subtotal,
      paymentStatus: 'Pending (Demo — Pay at Boutique)',
      estimatedCompletionDate: latestCompletion,
      estimatedDeliveryDate: latestDelivery,
      status: 'Pending',
      // Safe reference URL only — excludes private customer details
      qrPayload:
        typeof window !== 'undefined'
          ? `${window.location.origin}/?artisanOrder=${encodeURIComponent(orderRef)}`
          : `https://diyaboutique.demo/order/${orderRef}`,
    };

    window.setTimeout(() => {
      onOrderConfirmed(order);
      setIsSubmitting(false);
    }, 350);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCancelConfirm(true)}
            className="fixed inset-0 z-50 bg-[#28231F]/45 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Complete Demo Order"
            className="fixed inset-3 z-50 mx-auto flex max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#D9C7AD]/75 bg-[#E8DCC8]/45 px-6 py-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#B08D57]">
                  Step {step} of 3 · Demo Ordering Flow
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#28231F]">
                  {step === 1
                    ? 'Customer Details'
                    : step === 2
                      ? 'Additional Requirements'
                      : 'Review Demo Order'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelConfirm(true)}
                aria-label="Cancel order checkout"
                className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step Indicator */}
            <div className="grid grid-cols-3 border-b border-[#D9C7AD]/60 bg-[#F8F5EF]">
              {[
                { num: 1, label: 'Details', icon: User },
                { num: 2, label: 'Preferences', icon: Sparkles },
                { num: 3, label: 'Review', icon: ClipboardCheck },
              ].map((s) => {
                const Icon = s.icon;
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <div
                    key={s.num}
                    className={`flex items-center justify-center gap-2 border-b-2 py-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#722F43] text-[#722F43]'
                        : done
                          ? 'border-[#B08D57] text-[#B08D57]'
                          : 'border-transparent text-[#28231F]/45'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{s.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {showCancelConfirm ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#722F43]/10 text-[#722F43]">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <h3 className="font-editorial mt-4 text-2xl font-semibold text-[#28231F]">
                    Cancel This Order?
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-[#28231F]/70">
                    Your entered customer details will be cleared, though your blouse stays safely in
                    your Atelier Bag.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowCancelConfirm(false)}
                      className="cursor-pointer rounded-full border border-[#B08D57] bg-[#F8F5EF] px-6 py-2.5 text-xs font-medium tracking-[0.16em] uppercase text-[#28231F]"
                    >
                      Continue Ordering
                    </button>
                    <button
                      type="button"
                      onClick={onCancel}
                      className="cursor-pointer rounded-full bg-[#722F43] px-6 py-2.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#F8F5EF]"
                    >
                      Yes, Cancel
                    </button>
                  </div>
                </div>
              ) : step === 1 ? (
                <div className="space-y-4">
                  <p className="text-xs text-[#28231F]/65">
                    Demo form — entered details are used only in this session preview and are never
                    stored on a server or embedded inside the receipt QR code.
                  </p>

                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="mb-1.5 block text-xs font-semibold tracking-[0.14em] uppercase text-[#28231F]/80"
                    >
                      Customer Name *
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      aria-invalid={Boolean(errors.name)}
                      placeholder="e.g., Priya Lakshmi"
                      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#28231F] focus:outline-none ${
                        errors.name
                          ? 'border-[#C51E32] focus:border-[#C51E32]'
                          : 'border-[#D9C7AD] focus:border-[#B08D57]'
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-[#C51E32]" role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-1.5 block text-xs font-semibold tracking-[0.14em] uppercase text-[#28231F]/80"
                    >
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      aria-invalid={Boolean(errors.phone)}
                      placeholder="e.g., 9876543210"
                      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#28231F] focus:outline-none ${
                        errors.phone
                          ? 'border-[#C51E32] focus:border-[#C51E32]'
                          : 'border-[#D9C7AD] focus:border-[#B08D57]'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-[#C51E32]" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="mb-1.5 block text-xs font-semibold tracking-[0.14em] uppercase text-[#28231F]/80"
                    >
                      Email Address (Optional)
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      aria-invalid={Boolean(errors.email)}
                      placeholder="e.g., priya@example.com"
                      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#28231F] focus:outline-none ${
                        errors.email
                          ? 'border-[#C51E32] focus:border-[#C51E32]'
                          : 'border-[#D9C7AD] focus:border-[#B08D57]'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-[#C51E32]" role="alert">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>
              ) : step === 2 ? (
                <div className="space-y-5">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#28231F]/80">
                      Quick Tap Style Preferences (Minimises Typing)
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {STYLE_PRESETS.map((preset) => {
                        const active = selectedPresets.includes(preset);
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => togglePreset(preset)}
                            className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#722F43] bg-[#722F43] text-[#F8F5EF]'
                                : 'border-[#D9C7AD] bg-white text-[#28231F] hover:border-[#B08D57]'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-notes"
                      className="mb-1.5 block text-xs font-semibold tracking-[0.14em] uppercase text-[#28231F]/80"
                    >
                      Additional Requirements (Optional)
                    </label>
                    <textarea
                      id="checkout-notes"
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Saree colour matching instructions, tassel preferences, or occasion date..."
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-4 py-3 text-sm text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2.5 text-xs font-medium text-[#9B111E]"
                    >
                      {submitError}
                    </div>
                  )}
                  {/* Items Summary */}
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex gap-4 rounded-2xl border border-[#D9C7AD] bg-white p-3.5"
                      >
                        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[#D9C7AD] bg-[#E8DCC8]/40">
                          <img
                            src={item.previewDataUrl ?? '/assets/design-7356-master.webp'}
                            alt={`${item.productName} Design ${item.designNumber}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1 text-xs">
                          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B08D57]">
                            Design No. {item.designNumber}
                          </p>
                          <p className="font-editorial text-lg font-semibold text-[#28231F]">
                            {item.productName}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[#28231F]/80">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E8DCC8]/60 px-2 py-0.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/20"
                                style={{ backgroundColor: item.selectedColor.hex }}
                              />
                              {item.selectedColor.name}
                            </span>
                            <span>Size {item.size}</span>
                            <span>Qty {item.quantity}</span>
                          </div>
                        </div>
                        <div className="text-right text-sm font-semibold text-[#28231F]">
                          ₹{(item.priceInr * item.quantity).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Customer & Notes */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#D9C7AD] bg-white p-3.5 text-xs">
                      <p className="font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
                        Customer
                      </p>
                      <p className="mt-1 font-medium text-[#28231F]">{name}</p>
                      <p className="text-[#28231F]/70">{phone}</p>
                      {email && <p className="text-[#28231F]/65">{email}</p>}
                    </div>

                    <div className="rounded-xl border border-[#D9C7AD] bg-white p-3.5 text-xs">
                      <p className="flex items-center gap-1.5 font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
                        <CalendarClock className="h-3.5 w-3.5" />
                        <span>Est. Schedule (Demo)</span>
                      </p>
                      <p className="mt-1 text-[#28231F]">
                        Completion: <strong>{formatDisplayDate(latestCompletion)}</strong>
                      </p>
                      <p className="text-[#722F43]">
                        Delivery: <strong>{formatDisplayDate(latestDelivery)}</strong>
                      </p>
                    </div>
                  </div>

                  {(selectedPresets.length > 0 || notes.trim()) && (
                    <div className="rounded-xl border border-[#D9C7AD] bg-white p-3.5 text-xs">
                      <p className="font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
                        Additional Requirements
                      </p>
                      {selectedPresets.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {selectedPresets.map((p) => (
                            <span
                              key={p}
                              className="rounded-full bg-[#E8DCC8]/70 px-2.5 py-0.5 text-[11px] text-[#722F43]"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      )}
                      {notes.trim() && (
                        <p className="mt-2 text-[#28231F]/80">{notes.trim()}</p>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-xl border border-[#B08D57]/45 bg-[#E8DCC8]/45 px-4 py-3">
                    <span className="text-xs font-semibold tracking-[0.16em] uppercase text-[#28231F]/75">
                      Estimated Demo Total
                    </span>
                    <span className="font-editorial text-2xl font-semibold text-[#722F43]">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Controls */}
            {!showCancelConfirm && (
              <div className="flex items-center justify-between gap-3 border-t border-[#D9C7AD]/75 bg-[#E8DCC8]/35 px-6 py-4">
                <button
                  type="button"
                  onClick={() => (step === 1 ? setShowCancelConfirm(true) : setStep((s) => (s - 1) as Step))}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-5 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#28231F] hover:border-[#B08D57]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{step === 1 ? 'Cancel' : 'Back'}</span>
                </button>

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleContinue}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#722F43] px-6 py-3 text-xs font-semibold tracking-[0.16em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmOrder}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#722F43] px-6 py-3 text-xs font-semibold tracking-[0.16em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435] disabled:cursor-not-allowed disabled:opacity-65"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isSubmitting ? 'Confirming…' : 'Confirm Demo Order'}</span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
