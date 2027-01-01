import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Hammer,
  Palette,
  Scissors,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { DESIGN_7356_CONFIG } from '../data/design7356';
import { getCustomAariProducts } from '../data/customAariCollection';
import {
  hexToRgb,
  prepareBlouseBuffers,
  renderBlouseColorToCanvas,
  type PreparedBlouseBuffers,
} from '../engine/blouseRecolorEngine';
import { formatDisplayDate } from '../engine/productionScheduler';
import type { ColorSwatch, DemoOrder, OrderStatus, ProductConfig } from '../types/boutique';

interface ArtisanOrderViewProps {
  orders: DemoOrder[];
  focusedOrderRef?: string | null;
  onUpdateStatus: (orderRef: string, status: OrderStatus) => void;
  onBackHome: () => void;
}

const STATUS_OPTIONS: Array<{
  status: OrderStatus;
  icon: typeof Clock;
  activeClass: string;
}> = [
  {
    status: 'Pending',
    icon: Clock,
    activeClass: 'border-[#B08D57] bg-[#B08D57] text-[#F8F5EF]',
  },
  {
    status: 'In Progress',
    icon: Hammer,
    activeClass: 'border-[#722F43] bg-[#722F43] text-[#F8F5EF]',
  },
  {
    status: 'Completed',
    icon: CheckCircle2,
    activeClass: 'border-[#087A55] bg-[#087A55] text-[#F8F5EF]',
  },
];

function getStatusBadgeStyle(status: OrderStatus): string {
  if (status === 'Completed') return 'bg-[#087A55]/12 text-[#087A55] border-[#087A55]/30';
  if (status === 'In Progress') return 'bg-[#722F43]/12 text-[#722F43] border-[#722F43]/30';
  return 'bg-[#B08D57]/15 text-[#7c5f32] border-[#B08D57]/35';
}

const artisanBufferCache = new Map<string, Promise<PreparedBlouseBuffers>>();

function getCachedBlouseBuffers(
  masterUrl: string,
  fabricMaskUrl: string,
  embroideryMaskUrl: string,
  autoSegment: boolean
): Promise<PreparedBlouseBuffers> {
  const key = `${masterUrl}::${fabricMaskUrl}::${embroideryMaskUrl}::${autoSegment}`;
  let promise = artisanBufferCache.get(key);
  if (!promise) {
    promise = prepareBlouseBuffers(masterUrl, fabricMaskUrl, embroideryMaskUrl, autoSegment);
    artisanBufferCache.set(key, promise);
  }
  return promise;
}

function resolveOrderProductConfig(productId: string, designNumber: string): ProductConfig {
  if (
    productId === DESIGN_7356_CONFIG.productId ||
    designNumber === DESIGN_7356_CONFIG.designNumber
  ) {
    return DESIGN_7356_CONFIG;
  }
  const customMatch = getCustomAariProducts().find(
    (p) => p.productId === productId || p.designNumber === designNumber
  );
  return customMatch ?? DESIGN_7356_CONFIG;
}

interface ArtisanBlousePreviewProps {
  productId: string;
  designNumber: string;
  productName: string;
  selectedColor: ColorSwatch;
  previewDataUrl?: string;
}

function ArtisanBlousePreview({
  productId,
  designNumber,
  productName,
  selectedColor,
  previewDataUrl,
}: ArtisanBlousePreviewProps) {
  const [viewMode, setViewMode] = useState<'customer' | 'original'>('customer');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [buffers, setBuffers] = useState<PreparedBlouseBuffers | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const product = useMemo(
    () => resolveOrderProductConfig(productId, designNumber),
    [productId, designNumber]
  );
  const masterAsset = product.images[0];

  useEffect(() => {
    let cancelled = false;
    getCachedBlouseBuffers(
      masterAsset.url,
      masterAsset.fabricMaskUrl,
      masterAsset.embroideryMaskUrl,
      Boolean(masterAsset.autoSegment)
    )
      .then((prepared) => {
        if (!cancelled) setBuffers(prepared);
      })
      .catch(() => {
        // Fallback to previewDataUrl / original image if canvas segmentation fails
      });
    return () => {
      cancelled = true;
    };
  }, [masterAsset.url, masterAsset.fabricMaskUrl, masterAsset.embroideryMaskUrl, masterAsset.autoSegment]);

  useEffect(() => {
    if (!buffers || viewMode !== 'customer') return;
    const rgb = hexToRgb(selectedColor.hex);
    if (canvasRef.current) {
      renderBlouseColorToCanvas(buffers, canvasRef.current, rgb, selectedColor.silkTone);
    }
    if (zoomOpen && modalCanvasRef.current) {
      renderBlouseColorToCanvas(buffers, modalCanvasRef.current, rgb, selectedColor.silkTone);
    }
  }, [buffers, viewMode, selectedColor.hex, selectedColor.silkTone, zoomOpen]);

  const fallbackImg = previewDataUrl ?? masterAsset.url;

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded-xl border border-[#D9C7AD] bg-[#E8DCC8]/40 sm:h-40 sm:w-32">
          {viewMode === 'original' ? (
            <img
              src={masterAsset.url}
              alt={`${productName} Design ${designNumber} original reference`}
              className="h-full w-full object-cover"
            />
          ) : buffers ? (
            <canvas
              ref={canvasRef}
              aria-label={`${productName} Design ${designNumber} in ${selectedColor.name}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={fallbackImg}
              alt={`${productName} Design ${designNumber} in ${selectedColor.name}`}
              className="h-full w-full object-cover"
            />
          )}

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={`Enlarge blouse preview for Design ${designNumber}`}
            className="absolute bottom-1.5 right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF]/95 text-[#28231F] shadow-sm hover:border-[#722F43] hover:text-[#722F43]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Toggle between Customer Selected Colour & Original Photo */}
        <div
          role="group"
          aria-label="Blouse reference view"
          className="grid w-28 grid-cols-2 gap-1 rounded-lg border border-[#D9C7AD]/80 bg-[#F8F5EF] p-0.5 sm:w-32"
        >
          <button
            type="button"
            onClick={() => setViewMode('customer')}
            aria-pressed={viewMode === 'customer'}
            className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md py-1 text-[10px] font-semibold transition-colors ${
              viewMode === 'customer'
                ? 'bg-[#722F43] text-[#F8F5EF]'
                : 'text-[#28231F]/70 hover:text-[#28231F]'
            }`}
          >
            <Palette className="h-2.5 w-2.5" />
            <span>Selected</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('original')}
            aria-pressed={viewMode === 'original'}
            className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md py-1 text-[10px] font-semibold transition-colors ${
              viewMode === 'original'
                ? 'bg-[#28231F] text-[#F8F5EF]'
                : 'text-[#28231F]/70 hover:text-[#28231F]'
            }`}
          >
            <Eye className="h-2.5 w-2.5" />
            <span>Original</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Artisan Inspection Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#28231F]/75 p-4 backdrop-blur-xs"
          onClick={() => setZoomOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Design ${designNumber} artisan inspection`}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 px-4 py-3">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#B08D57]">
                  Design No. {designNumber}
                </p>
                <p className="font-editorial text-lg font-semibold text-[#28231F]">
                  {viewMode === 'customer'
                    ? `Customer Shade: ${selectedColor.name}`
                    : 'Original Reference Photo'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close enlarged preview"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-[#E8DCC8]/30 p-3">
              <div className="overflow-hidden rounded-xl border border-[#D9C7AD] bg-white">
                {viewMode === 'original' ? (
                  <img
                    src={masterAsset.url}
                    alt={`${productName} Design ${designNumber} original`}
                    className="max-h-[65vh] w-full object-contain"
                  />
                ) : buffers ? (
                  <canvas
                    ref={modalCanvasRef}
                    className="max-h-[65vh] w-full object-contain"
                  />
                ) : (
                  <img
                    src={fallbackImg}
                    alt={`${productName} Design ${designNumber} in ${selectedColor.name}`}
                    className="max-h-[65vh] w-full object-contain"
                  />
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#D9C7AD]/70 bg-white px-4 py-3">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#28231F]">
                <span
                  className="h-4 w-4 rounded-full border border-black/20"
                  style={{ backgroundColor: selectedColor.hex }}
                />
                <span>{selectedColor.name}</span>
                <span className="font-mono text-[11px] text-[#28231F]/60">
                  {selectedColor.hex}
                </span>
              </div>
              <div className="inline-flex rounded-full border border-[#D9C7AD] bg-[#F8F5EF] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('customer')}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold ${
                    viewMode === 'customer'
                      ? 'bg-[#722F43] text-[#F8F5EF]'
                      : 'text-[#28231F]/75'
                  }`}
                >
                  Customer Colour
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('original')}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold ${
                    viewMode === 'original'
                      ? 'bg-[#28231F] text-[#F8F5EF]'
                      : 'text-[#28231F]/75'
                  }`}
                >
                  Original
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ArtisanOrderView({
  orders,
  focusedOrderRef,
  onUpdateStatus,
  onBackHome,
}: ArtisanOrderViewProps) {
  return (
    <main className="min-h-screen bg-[#F8F5EF] pb-20 pt-6 sm:pt-10">
      <div className="mx-auto max-w-md px-4 sm:max-w-xl sm:px-6">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between border-b border-[#D9C7AD]/70 pb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium tracking-[0.16em] uppercase text-[#28231F]/80 hover:text-[#722F43]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/60 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#722F43]">
            <Scissors className="h-3 w-3" />
            <span>Artisan Mobile View</span>
          </span>
        </div>

        {/* Heading */}
        <header className="mb-6">
          <h1 className="font-editorial text-3xl font-semibold text-[#28231F] sm:text-4xl">
            Workshop <span className="italic font-normal text-[#722F43]">Order Board</span>
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#28231F]/70">
            Smartphone-optimised demo view for Vellore Aari artisans. Status updates below are
            simulated in memory only — no authentication or backend persistence is connected.
          </p>
        </header>

        {/* Orders List */}
        <div className="space-y-5">
          {orders.map((order) => {
            const primary = order.items[0];
            const isHighlighted = focusedOrderRef === order.orderRef;

            return (
              <motion.article
                key={order.orderRef}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className={`overflow-hidden rounded-[1.5rem] border bg-white shadow-sm ${
                  isHighlighted ? 'border-[#722F43] ring-2 ring-[#722F43]/15' : 'border-[#D9C7AD]'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-center justify-between border-b border-[#D9C7AD]/60 bg-[#E8DCC8]/35 px-4 py-3">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B08D57]">
                      Order Reference
                    </p>
                    <p className="font-mono text-sm font-semibold text-[#28231F]">
                      {order.orderRef}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${getStatusBadgeStyle(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Design & Colour */}
                {primary && (
                  <div className="flex gap-4 p-4">
                    <ArtisanBlousePreview
                      productId={primary.productId}
                      designNumber={primary.designNumber}
                      productName={primary.productName}
                      selectedColor={primary.selectedColor}
                      previewDataUrl={primary.previewDataUrl}
                    />
                    <div className="flex-1 text-xs">
                      <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#B08D57]">
                        Design No. {primary.designNumber}
                      </span>
                      <h2 className="font-editorial text-xl font-semibold text-[#28231F]">
                        {primary.productName}
                      </h2>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-2.5 py-1 text-[11px] font-medium text-[#28231F]">
                        <span
                          className="h-3 w-3 rounded-full border border-black/20"
                          style={{ backgroundColor: primary.selectedColor.hex }}
                        />
                        <span>{primary.selectedColor.name}</span>
                        <span className="font-mono text-[10px] text-[#28231F]/60">
                          {primary.selectedColor.hex}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#28231F]/70">
                        Size {primary.size} · Qty {primary.quantity}
                      </p>
                      <p className="mt-2 text-[11px] leading-snug text-[#722F43]/85">
                        Showing customer-selected fabric shade with original Aari embroidery
                        preserved. Tap preview to enlarge.
                      </p>
                    </div>
                  </div>
                )}

                {/* Requirements & Expected Date */}
                <div className="space-y-3 border-t border-[#D9C7AD]/60 px-4 py-3.5 text-xs">
                  <div className="flex items-center gap-2 text-[#722F43]">
                    <CalendarClock className="h-4 w-4 shrink-0 text-[#B08D57]" />
                    <span>
                      Expected completion:{' '}
                      <strong>{formatDisplayDate(order.estimatedCompletionDate)}</strong>
                    </span>
                  </div>

                  <div>
                    <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#B08D57]">
                      <Sparkles className="h-3 w-3" />
                      <span>Customer Requirements</span>
                    </p>
                    {order.stylePresets.length > 0 && (
                      <div className="mb-1.5 flex flex-wrap gap-1.5">
                        {order.stylePresets.map((preset) => (
                          <span
                            key={preset}
                            className="rounded-full bg-[#E8DCC8]/70 px-2.5 py-0.5 text-[11px] text-[#722F43]"
                          >
                            {preset}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-[#28231F]/80">
                      {order.additionalRequirements || 'Standard atelier finishing as specified.'}
                    </p>
                  </div>
                </div>

                {/* Demo Status Controls */}
                <div className="border-t border-[#D9C7AD]/60 bg-[#F8F5EF]/80 p-3.5">
                  <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#28231F]/60">
                    Update Status (Demo)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUS_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = order.status === opt.status;
                      return (
                        <button
                          key={opt.status}
                          type="button"
                          onClick={() => onUpdateStatus(order.orderRef, opt.status)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-[11px] font-semibold transition-all ${
                            active
                              ? opt.activeClass
                              : 'border-[#D9C7AD] bg-white text-[#28231F]/80 hover:border-[#B08D57]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{opt.status}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
