import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  RotateCcw,
  Ruler,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  DESIGN_7356_CONFIG,
  SIZE_OPTIONS,
  buildDemoProductionQueue,
} from '../data/design7356';
import {
  captureCanvasThumbnail,
  hexToRgb,
  prepareBlouseBuffers,
  renderBlouseColorToCanvas,
  renderDebugMaskToCanvas,
  type PreparedBlouseBuffers,
  type RecolorDebugView,
} from '../engine/blouseRecolorEngine';
import {
  calculateProductionEstimate,
  formatDisplayDate,
  toIsoDate,
} from '../engine/productionScheduler';
import { fetchLiveProductionQueue } from '../services/boutiqueApi';
import type { CartItem, ColorSwatch, ProductConfig, ProductionDayBooking } from '../types/boutique';

interface ProductCustomisationPageProps {
  product?: ProductConfig;
  masterColors?: ColorSwatch[];
  initialColorId?: string;
  backLabel?: string;
  onBackHome: () => void;
  onAddToCart: (item: CartItem) => void;
  onOpenCart: () => void;
  reducedMotion: boolean;
}

export function ProductCustomisationPage({
  product = DESIGN_7356_CONFIG,
  masterColors,
  initialColorId,
  backLabel = 'Back to Boutique',
  onBackHome,
  onAddToCart,
  onOpenCart,
  reducedMotion,
}: ProductCustomisationPageProps) {
  const masterAsset = product.images[0];
  const isAutoSegmented = Boolean(masterAsset?.autoSegment);

  const activePalette = useMemo(
    () => (masterColors && masterColors.length > 0 ? masterColors : product.availableColors),
    [masterColors, product.availableColors]
  );

  const [colorSearch, setColorSearch] = useState('');
  const [selectedFamily, setSelectedFamily] = useState<string>('ALL');

  const colorFamilies = useMemo(() => {
    const set = new Set<string>();
    for (const c of activePalette) {
      if (c.family) set.add(c.family);
    }
    return Array.from(set);
  }, [activePalette]);

  const filteredPalette = useMemo(() => {
    const q = colorSearch.trim().toLowerCase();
    return activePalette.filter((c) => {
      if (selectedFamily !== 'ALL' && c.family !== selectedFamily) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.hex.toLowerCase().includes(q) ||
        (c.family?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [activePalette, colorSearch, selectedFamily]);

  const resolvedInitialColor: ColorSwatch | null = useMemo(() => {
    if (initialColorId) {
      const explicit = activePalette.find(
        (c) => c.id === initialColorId || c.name.toLowerCase() === initialColorId.toLowerCase()
      );
      if (explicit) return explicit;
    }
    if (isAutoSegmented) {
      return null; // Show original dropped blouse photo until customer picks one of the shades
    }
    return (
      activePalette.find(
        (c) => c.id === product.defaultColorId || c.name.toLowerCase() === 'wine'
      ) ?? activePalette[0]
    );
  }, [initialColorId, isAutoSegmented, activePalette, product.defaultColorId]);

  const [selectedColor, setSelectedColor] = useState<ColorSwatch | null>(resolvedInitialColor);
  const [selectedSize, setSelectedSize] = useState<string>('36 (M)');
  const [measurementMode, setMeasurementMode] = useState<
    'Standard Boutique Size' | 'Custom Measurements (At Checkout / Boutique Call)'
  >('Standard Boutique Size');
  const [customMeasureNote, setCustomMeasureNote] = useState('');
  const [showScheduleDetails, setShowScheduleDetails] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [buffersReady, setBuffersReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [canvasAspect, setCanvasAspect] = useState<string>('1432 / 1462');
  const [debugView, setDebugView] = useState<RecolorDebugView>('recolored');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const buffersRef = useRef<PreparedBlouseBuffers | null>(null);
  const reusableImageDataRef = useRef<ImageData | undefined>(undefined);
  const currentRgbRef = useRef<[number, number, number] | null>(
    resolvedInitialColor ? hexToRgb(resolvedInitialColor.hex) : null
  );
  const animFrameRef = useRef<number | null>(null);

  // Sync state when navigating to a different design or preset color
  useEffect(() => {
    setSelectedColor(resolvedInitialColor);
    currentRgbRef.current = resolvedInitialColor ? hexToRgb(resolvedInitialColor.hex) : null;
    reusableImageDataRef.current = undefined;
  }, [product.productId, resolvedInitialColor]);

  // Load master photograph + fabric mask + embroidery protection mask once per product
  useEffect(() => {
    let cancelled = false;
    setBuffersReady(false);
    setLoadError(null);
    buffersRef.current = null;

    prepareBlouseBuffers(
      masterAsset.url,
      masterAsset.fabricMaskUrl,
      masterAsset.embroideryMaskUrl,
      Boolean(masterAsset.autoSegment)
    )
      .then((buffers) => {
        if (cancelled) return;
        buffersRef.current = buffers;
        setCanvasAspect(`${buffers.width} / ${buffers.height}`);
        setBuffersReady(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to initialize blouse studio');
      });

    return () => {
      cancelled = true;
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [
    masterAsset.url,
    masterAsset.fabricMaskUrl,
    masterAsset.embroideryMaskUrl,
    masterAsset.autoSegment,
  ]);

  // Render original pixels, debug mask, or smoothly transition fabric colour on the SAME canvas
  useEffect(() => {
    const buffers = buffersRef.current;
    const canvas = canvasRef.current;
    if (!buffersReady || !buffers || !canvas) return;

    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (import.meta.env.DEV && debugView !== 'recolored') {
      reusableImageDataRef.current = renderDebugMaskToCanvas(
        buffers,
        canvas,
        debugView,
        reusableImageDataRef.current
      );
      return;
    }

    // If showing original un-recolored photo (for newly dropped custom-aari photos)
    if (!selectedColor) {
      if (canvas.width !== buffers.width || canvas.height !== buffers.height) {
        canvas.width = buffers.width;
        canvas.height = buffers.height;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const imgData = reusableImageDataRef.current ?? ctx.createImageData(buffers.width, buffers.height);
        imgData.data.set(buffers.originalPixels);
        ctx.putImageData(imgData, 0, 0);
        reusableImageDataRef.current = imgData;
      }
      currentRgbRef.current = null;
      return;
    }

    const targetRgb = hexToRgb(selectedColor.hex);
    const startRgb: [number, number, number] = currentRgbRef.current
      ? [...currentRgbRef.current]
      : [...targetRgb];

    if (
      reducedMotion ||
      (startRgb[0] === targetRgb[0] &&
        startRgb[1] === targetRgb[1] &&
        startRgb[2] === targetRgb[2])
    ) {
      reusableImageDataRef.current = renderBlouseColorToCanvas(
        buffers,
        canvas,
        targetRgb,
        selectedColor.silkTone,
        reusableImageDataRef.current
      );
      currentRgbRef.current = targetRgb;
      return;
    }

    const durationMs = 250;
    const startTime = performance.now();

    const step = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - rawT, 3);
      const interp: [number, number, number] = [
        Math.round(startRgb[0] + (targetRgb[0] - startRgb[0]) * eased),
        Math.round(startRgb[1] + (targetRgb[1] - startRgb[1]) * eased),
        Math.round(startRgb[2] + (targetRgb[2] - startRgb[2]) * eased),
      ];

      reusableImageDataRef.current = renderBlouseColorToCanvas(
        buffers,
        canvas,
        interp,
        selectedColor.silkTone,
        reusableImageDataRef.current
      );
      currentRgbRef.current = interp;

      if (rawT < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [buffersReady, selectedColor, reducedMotion, debugView]);

  // Live production & delivery date estimation using product-specific minimumWorkingDays
  const referenceDateIso = useMemo(() => toIsoDate(new Date()), []);
  const [liveQueue, setLiveQueue] = useState<ProductionDayBooking[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchLiveProductionQueue().then((res) => {
      if (cancelled || !res.connected) return;
      const entries: ProductionDayBooking[] = Object.entries(res.bookedSlotsByDate).map(
        ([date, bookedSlots]) => ({ date, bookedSlots, orderRefs: [] })
      );
      setLiveQueue(entries);
    });
    return () => {
      cancelled = true;
    };
  }, [product.productId]);

  const demoQueue = useMemo(() => buildDemoProductionQueue(referenceDateIso), [referenceDateIso]);
  const activeQueue = liveQueue ?? demoQueue;
  const estimate = useMemo(
    () => calculateProductionEstimate(product, activeQueue, referenceDateIso),
    [product, activeQueue, referenceDateIso]
  );

  const activeColorForCart = selectedColor ?? product.availableColors[0];

  const handleAddToCart = () => {
    const previewDataUrl = canvasRef.current ? captureCanvasThumbnail(canvasRef.current) : undefined;
    const cartColor: ColorSwatch = selectedColor ?? {
      id: 'original',
      name: 'Original Silk Shade',
      hex: activeColorForCart.hex,
    };

    const cartItem: CartItem = {
      id: `${product.productId}-${cartColor.id}-${selectedSize}-${Date.now()}`,
      productId: product.productId,
      designNumber: product.designNumber,
      productName: product.name,
      selectedColor: cartColor,
      size: selectedSize,
      measurementMode,
      estimatedCompletionDate: estimate.estimatedCompletionDate,
      estimatedDeliveryDate: estimate.estimatedDeliveryDate,
      priceInr: product.basePriceInr,
      quantity: 1,
      previewDataUrl,
    };

    onAddToCart(cartItem);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2600);
  };

  return (
    <main className="min-h-screen bg-[#F8F5EF] pb-20 pt-6 sm:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Top breadcrumb / back control */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7AD]/60 pb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.16em] uppercase text-[#28231F]/80 transition-colors hover:text-[#722F43]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </button>

          <div className="flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#B08D57]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Design No. {product.designNumber} · Bespoke Colour Studio</span>
          </div>
        </div>

        {/* MAIN TWO-COLUMN PRODUCT LAYOUT */}
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* LEFT SIDE: ONLY ONE BLOUSE IMAGE IN ELEGANT EDITORIAL FRAME */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <motion.div
              key={product.productId}
              initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-[2rem] border border-[#B08D57]/40 bg-gradient-to-b from-[#E8DCC8]/55 to-[#D9C7AD]/35 p-3 shadow-xl shadow-[#28231F]/10 sm:p-4"
            >
              <div
                className="relative w-full overflow-hidden rounded-[1.45rem] bg-[#E8DCC8]"
                style={{ aspectRatio: canvasAspect }}
              >
                {!buffersReady && !loadError && (
                  <img
                    src={masterAsset.url}
                    alt={masterAsset.alt}
                    className="h-full w-full object-cover"
                  />
                )}

                {loadError && (
                  <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#722F43]">
                    {loadError}
                  </div>
                )}

                <canvas
                  ref={canvasRef}
                  aria-label={`${product.name} Design ${product.designNumber} in ${
                    selectedColor?.name ?? 'Original Silk Shade'
                  } with original Aari embroidery`}
                  className={`h-full w-full object-cover transition-opacity duration-300 ${
                    buffersReady ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* Subtle bottom-left live shade indicator pill */}
                <div className="pointer-events-none absolute bottom-3.5 left-3.5 inline-flex items-center gap-2 rounded-full border border-[#F8F5EF]/60 bg-[#F8F5EF]/90 px-3.5 py-1.5 text-xs font-medium text-[#28231F] shadow-sm backdrop-blur-md">
                  {selectedColor ? (
                    <span
                      className="h-3 w-3 rounded-full border border-black/15 transition-colors duration-200"
                      style={{ backgroundColor: selectedColor.hex }}
                    />
                  ) : (
                    <Sparkles className="h-3 w-3 text-[#B08D57]" />
                  )}
                  <span>{selectedColor ? selectedColor.name : 'Original Photograph'}</span>
                  <span className="text-[10px] tracking-[0.14em] uppercase text-[#B08D57]">
                    · Embroidery Preserved
                  </span>
                </div>
              </div>
            </motion.div>

            <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-[#28231F]/65">
              <ShieldCheck className="h-4 w-4 text-[#B08D57]" />
              <span>
                Fabric-region mask isolates silk colour while preserving gold zari, Aari embroidery
                &amp; stitch texture.
              </span>
            </p>

            {import.meta.env.DEV && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B08D57]/60 bg-[#E8DCC8]/40 p-2">
                <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#722F43]">
                  Dev Mask Debug:
                </span>
                {(
                  [
                    { id: 'recolored', label: 'Recoloured' },
                    { id: 'original', label: 'Original' },
                    { id: 'fabric-mask', label: 'Fabric Mask' },
                    { id: 'embroidery-mask', label: 'Embroidery Mask' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDebugView(opt.id)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      debugView === opt.id
                        ? 'bg-[#722F43] text-[#F8F5EF]'
                        : 'bg-[#F8F5EF] text-[#28231F]/80 hover:text-[#722F43]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT SIDE: PRODUCT DETAILS, 15 COLOUR SWATCHES, SIZE, PRODUCTION ESTIMATE, ADD TO CART */}
          <motion.div
            key={`${product.productId}-details`}
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            {/* Design Number & Title */}
            <div className="border-b border-[#D9C7AD]/70 pb-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/55 px-3.5 py-1 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#722F43]">
                Design Number: {product.designNumber}
              </div>

              <h1 className="font-editorial mt-3 text-3xl font-semibold leading-tight text-[#28231F] sm:text-5xl">
                {product.name}
              </h1>
              <p className="mt-1 text-sm font-medium text-[#722F43]">{product.subtitle}</p>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-editorial text-3xl font-semibold text-[#28231F]">
                  ₹{product.basePriceInr.toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-[#28231F]/60">
                  Includes bespoke silk dyeing &amp; custom Aari finish (Demo Price)
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#28231F]/80">
                {product.description}
              </p>
            </div>

            {/* 15 COLOUR PALETTE SECTION */}
            <section className="border-b border-[#D9C7AD]/70 py-6" aria-labelledby="palette-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="palette-heading"
                    className="text-xs font-semibold tracking-[0.22em] uppercase text-[#28231F]/70"
                  >
                    Silk Colour Palette ({activePalette.length} Shades)
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="text-sm text-[#28231F]/70">Selected Colour:</span>
                    {selectedColor ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 font-editorial text-xl font-semibold text-[#722F43]">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: selectedColor.hex }}
                          />
                          {selectedColor.name}
                        </span>
                        <span className="rounded bg-[#E8DCC8]/70 px-1.5 py-0.5 font-mono text-[11px] text-[#28231F]/70">
                          {selectedColor.hex}
                        </span>
                      </>
                    ) : (
                      <span className="font-editorial text-xl font-semibold text-[#722F43]">
                        Original Silk Shade (Select a swatch to preview)
                      </span>
                    )}
                  </div>
                </div>

                {isAutoSegmented && selectedColor && (
                  <button
                    type="button"
                    onClick={() => setSelectedColor(null)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-3 py-1 text-[11px] font-medium text-[#28231F]/75 transition-colors hover:border-[#B08D57] hover:text-[#722F43]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Original</span>
                  </button>
                )}
              </div>

              {activePalette.length > 15 && (
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#B08D57]" />
                    <input
                      type="search"
                      value={colorSearch}
                      onChange={(e) => setColorSearch(e.target.value)}
                      placeholder="Search colour name or HEX..."
                      aria-label="Search blouse silk colours"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white py-2 pl-8 pr-3 text-xs text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                  {colorFamilies.length > 0 && (
                    <select
                      value={selectedFamily}
                      onChange={(e) => setSelectedFamily(e.target.value)}
                      aria-label="Filter by colour family"
                      className="rounded-xl border border-[#D9C7AD] bg-white px-3 py-2 text-xs text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    >
                      <option value="ALL">All Families ({activePalette.length})</option>
                      {colorFamilies.map((fam) => (
                        <option key={fam} value={fam}>
                          {fam}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div
                role="radiogroup"
                aria-label="Select blouse silk colour"
                className={`mt-5 grid grid-cols-5 gap-x-2 gap-y-4 sm:gap-x-3 ${
                  activePalette.length > 15 ? 'max-h-72 overflow-y-auto pr-1' : ''
                }`}
              >
                {filteredPalette.map((swatch, idx) => {
                  const isSelected = selectedColor?.id === swatch.id;
                  const cleanHex = swatch.hex.replace('#', '');
                  const hexNum = parseInt(cleanHex, 16);
                  const lum =
                    (0.299 * ((hexNum >> 16) & 255) +
                      0.587 * ((hexNum >> 8) & 255) +
                      0.114 * (hexNum & 255)) /
                    255;
                  const isLightSwatch = lum > 0.68;
                  return (
                    <motion.button
                      key={swatch.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Select colour ${swatch.name} (${swatch.hex})`}
                      onClick={() => setSelectedColor(swatch)}
                      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: Math.min(idx * 0.015, 0.25) }}
                      whileHover={reducedMotion ? undefined : { scale: 1.07 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                      className="group flex flex-col items-center gap-1.5 focus:outline-none"
                    >
                      <span
                        className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 sm:h-12 sm:w-12 ${
                          isSelected
                            ? 'scale-105 ring-2 ring-[#B08D57] ring-offset-2 ring-offset-[#F8F5EF] shadow-md'
                            : 'ring-1 ring-[#28231F]/20 group-hover:ring-2 group-hover:ring-[#B08D57]/70 group-focus-visible:ring-2 group-focus-visible:ring-[#B08D57]'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {isSelected && (
                          <Check
                            className={`h-4 w-4 ${
                              isLightSwatch ? 'text-[#28231F]' : 'text-[#F8F5EF]'
                            }`}
                          />
                        )}
                      </span>
                      <span
                        className={`text-center text-[11px] leading-tight transition-colors ${
                          isSelected
                            ? 'font-semibold text-[#722F43]'
                            : 'font-normal text-[#28231F]/75 group-hover:text-[#28231F]'
                        }`}
                      >
                        {swatch.name}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* SIZE & MEASUREMENT OPTIONS */}
            <section className="space-y-5 border-b border-[#D9C7AD]/70 py-6">
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#28231F]/70">
                    Size Selection (Demo)
                  </span>
                  <span className="text-xs text-[#722F43]">Selected: {selectedSize}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {SIZE_OPTIONS.map((opt) => {
                    const active = selectedSize === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedSize(opt.label)}
                        className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition-all ${
                          active
                            ? 'border-[#B08D57] bg-[#722F43] text-[#F8F5EF] shadow-xs'
                            : 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F] hover:border-[#B08D57]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] uppercase text-[#28231F]/70">
                  <Ruler className="h-3.5 w-3.5 text-[#B08D57]" />
                  <span>Measurement Option (Demo)</span>
                </span>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      'Standard Boutique Size',
                      'Custom Measurements (At Checkout / Boutique Call)',
                    ] as const
                  ).map((mode) => {
                    const active = measurementMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setMeasurementMode(mode)}
                        className={`rounded-xl border px-3.5 py-3 text-left text-xs transition-all ${
                          active
                            ? 'border-[#B08D57] bg-[#E8DCC8]/75 font-semibold text-[#722F43]'
                            : 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/80 hover:border-[#B08D57]'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>

                {measurementMode !== 'Standard Boutique Size' && (
                  <div className="mt-2.5 space-y-2.5">
                    <div className="flex flex-wrap gap-2" aria-label="Quick style presets">
                      {['Elbow Sleeve', 'Short Sleeve', 'Deep Back', 'Boat Neck'].map((preset) => {
                        const selected = customMeasureNote.includes(preset);
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setCustomMeasureNote((prev) => {
                                const parts = prev
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                if (parts.includes(preset)) {
                                  return parts.filter((p) => p !== preset).join(', ');
                                }
                                return [...parts, preset].join(', ');
                              })
                            }
                            className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                              selected
                                ? 'border-[#722F43] bg-[#722F43] text-[#F8F5EF]'
                                : 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/80 hover:border-[#B08D57]'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      value={customMeasureNote}
                      onChange={(e) => setCustomMeasureNote(e.target.value)}
                      placeholder="Optional note: sleeve length, blouse length, back depth (demo)"
                      aria-label="Custom measurement notes"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-xs text-[#28231F] placeholder:text-[#28231F]/45 focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* PRODUCTION TIME & DELIVERY ESTIMATION */}
            <section className="border-b border-[#D9C7AD]/70 py-6">
              <div className="rounded-2xl border border-[#B08D57]/45 bg-[#E8DCC8]/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-[#722F43]" />
                    <h2 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#28231F]">
                      Production &amp; Delivery Estimate
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#B08D57]/40 bg-[#F8F5EF] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-[#722F43]">
                    {liveQueue ? 'Live Boutique Queue' : 'Demo Schedule Data'}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] p-3.5">
                    <p className="text-[11px] tracking-[0.12em] uppercase text-[#28231F]/60">
                      Estimated Completion
                    </p>
                    <p className="font-editorial mt-1 text-xl font-semibold text-[#28231F]">
                      {formatDisplayDate(estimate.estimatedCompletionDate)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#722F43]">
                      Design {product.designNumber} min. {estimate.minimumWorkingDays} working days
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] p-3.5">
                    <p className="flex items-center gap-1 text-[11px] tracking-[0.12em] uppercase text-[#28231F]/60">
                      <Truck className="h-3.5 w-3.5 text-[#B08D57]" />
                      <span>Estimated Delivery</span>
                    </p>
                    <p className="font-editorial mt-1 text-xl font-semibold text-[#722F43]">
                      {formatDisplayDate(estimate.estimatedDeliveryDate)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#28231F]/65">
                      Includes +{estimate.estimatedShippingDays} days separate transit
                    </p>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-[#28231F]/80">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B08D57]" />
                  <span>
                    All dates shown are <strong>estimates</strong>. {estimate.notes} Sundays &amp;
                    configured holidays are excluded.
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() => setShowScheduleDetails((v) => !v)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#722F43] hover:underline"
                >
                  <span>
                    {showScheduleDetails
                      ? 'Hide Demo Queue & Holiday Calculation'
                      : 'View Demo Queue & 3-Orders/Day Capacity'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      showScheduleDetails ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {showScheduleDetails && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 space-y-2 border-t border-[#D9C7AD] pt-3 text-xs text-[#28231F]/75">
                        <p className="font-semibold text-[#28231F]">
                          Simulated Atelier Queue (Max {product.dailyProductionCapacity} blouses/day):
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {demoQueue.map((day) => {
                            const full = day.bookedSlots >= product.dailyProductionCapacity;
                            const isAssigned = day.date === estimate.queueStartDate;
                            return (
                              <div
                                key={day.date}
                                className={`rounded-lg border px-2.5 py-2 ${
                                  isAssigned
                                    ? 'border-[#722F43] bg-[#722F43]/10 font-medium text-[#722F43]'
                                    : 'border-[#D9C7AD] bg-[#F8F5EF]'
                                }`}
                              >
                                <div className="text-[11px]">{formatDisplayDate(day.date)}</div>
                                <div className="mt-0.5 text-[10px]">
                                  {day.bookedSlots}/{product.dailyProductionCapacity} slots{' '}
                                  {full ? '(Full)' : isAssigned ? '← Your Slot' : '(Open)'}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {estimate.skippedHolidays.length > 0 && (
                          <p className="text-[11px] text-[#722F43]">
                            Configured boutique holiday(s) accounted for:{' '}
                            {estimate.skippedHolidays.map(formatDisplayDate).join(', ')}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* ADD TO CART CTA */}
            <div className="pt-6">
              <div className="flex flex-col gap-3 sm:flex-row">
                <motion.button
                  type="button"
                  onClick={handleAddToCart}
                  whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                  className="inline-flex flex-1 items-center justify-center gap-2.5 rounded-full bg-[#722F43] px-8 py-4 text-xs font-semibold tracking-[0.2em] uppercase text-[#F8F5EF] shadow-lg shadow-[#722F43]/20 transition-all hover:bg-[#5b2434] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                >
                  {addedFeedback ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Added to Atelier Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span>
                        Add to Cart · {selectedColor ? selectedColor.name : 'Original Shade'}
                      </span>
                    </>
                  )}
                </motion.button>

                {addedFeedback && (
                  <motion.button
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    type="button"
                    onClick={onOpenCart}
                    className="inline-flex items-center justify-center rounded-full border border-[#B08D57] bg-[#E8DCC8]/70 px-6 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#28231F] transition-colors hover:bg-[#E8DCC8]"
                  >
                    View Bag
                  </motion.button>
                )}
              </div>

              {/* Craft specifications list */}
              <ul className="mt-6 space-y-2 border-t border-[#D9C7AD]/70 pt-5 text-xs text-[#28231F]/75">
                {product.craftDetails.map((detail) => (
                  <li key={detail} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B08D57]" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
