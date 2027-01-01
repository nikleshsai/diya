import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { getBannerCroppedCardUrl } from '../engine/autoBlouseSegmenter';
import type { AariCollectionItem } from '../data/customAariCollection';
import type { ProductConfig } from '../types/boutique';

interface CurvedAariGalleryProps {
  items: AariCollectionItem[];
  onSelectProduct: (product: ProductConfig) => void;
  reducedMotion: boolean;
  collectionName: string;
}

interface GalleryMetrics {
  cardWidth: number;
  cardHeight: number;
  spacing: number;
  perspective: number;
  rotateStep: number;
  depthStep: number;
  scaleStep: number;
  stageHeight: number;
}

function getMetricsForWidth(w: number): GalleryMetrics {
  if (w < 640) {
    return {
      cardWidth: 206,
      cardHeight: 296,
      spacing: 170,
      perspective: 900,
      rotateStep: 17,
      depthStep: 56,
      scaleStep: 0.1,
      stageHeight: 350,
    };
  }
  if (w < 1024) {
    return {
      cardWidth: 248,
      cardHeight: 348,
      spacing: 214,
      perspective: 1180,
      rotateStep: 19,
      depthStep: 78,
      scaleStep: 0.105,
      stageHeight: 410,
    };
  }
  return {
    cardWidth: 292,
    cardHeight: 406,
    spacing: 264,
    perspective: 1450,
    rotateStep: 21,
    depthStep: 96,
    scaleStep: 0.11,
    stageHeight: 472,
  };
}

/**
 * Wraps an item index delta symmetrically into [-count/2, +count/2]
 * so the gallery forms a balanced concave curved wall on both sides of the centre card.
 */
function wrapDelta(rawDelta: number, count: number): number {
  if (count <= 1) return rawDelta;
  let d = ((rawDelta % count) + count) % count;
  if (d > count / 2) d -= count;
  return d;
}

function normalizeIndex(value: number, count: number): number {
  if (count <= 0) return 0;
  return ((Math.round(value) % count) + count) % count;
}

interface GalleryCardImageProps {
  item: AariCollectionItem;
}

function GalleryCardImage({ item }: GalleryCardImageProps) {
  const rawUrl = item.imagePath ?? '';
  const [displayUrl, setDisplayUrl] = useState(rawUrl);

  useEffect(() => {
    let active = true;
    setDisplayUrl(rawUrl);
    if (!rawUrl) return;

    getBannerCroppedCardUrl(rawUrl)
      .then((cropped) => {
        if (active && cropped) setDisplayUrl(cropped);
      })
      .catch(() => {
        /* fallback cleanly to original URL */
      });

    return () => {
      active = false;
    };
  }, [rawUrl]);

  return (
    <img
      src={displayUrl}
      alt={item.productRef?.images[0]?.alt ?? `${item.title} Design ${item.designNumber}`}
      loading="lazy"
      draggable={false}
      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
    />
  );
}

export function CurvedAariGallery({
  items,
  onSelectProduct,
  reducedMotion,
  collectionName,
}: CurvedAariGalleryProps) {
  const count = items.length;
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [metrics, setMetrics] = useState<GalleryMetrics>(() =>
    getMetricsForWidth(typeof window !== 'undefined' ? window.innerWidth : 1280)
  );
  const [offset, setOffset] = useState<number>(0);

  const currentOffsetRef = useRef(0);
  const targetOffsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const startOffsetRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const didDragRef = useRef(false);
  const wheelSnapTimerRef = useRef<number | null>(null);

  // Measure viewport / container width cleanly for responsive 3D curve
  useEffect(() => {
    const updateMetrics = () => {
      setMetrics(getMetricsForWidth(window.innerWidth));
    };
    updateMetrics();
    window.addEventListener('resize', updateMetrics);
    return () => window.removeEventListener('resize', updateMetrics);
  }, []);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startAnimation = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const curr = currentOffsetRef.current;
      const target = targetOffsetRef.current;

      if (reducedMotion || draggingRef.current) {
        currentOffsetRef.current = target;
        setOffset(target);
        rafRef.current = null;
        return;
      }

      const diff = target - curr;
      if (Math.abs(diff) < 0.0015) {
        currentOffsetRef.current = target;
        setOffset(target);
        rafRef.current = null;
        return;
      }

      const next = curr + diff * 0.14;
      currentOffsetRef.current = next;
      setOffset(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [reducedMotion]);

  useEffect(() => {
    return () => {
      stopAnimation();
      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
      }
    };
  }, [stopAnimation]);

  const scrollToOffset = useCallback(
    (nextTarget: number) => {
      targetOffsetRef.current = nextTarget;
      startAnimation();
    },
    [startAnimation]
  );

  const handleStep = useCallback(
    (dir: -1 | 1) => {
      const snapped = Math.round(targetOffsetRef.current);
      scrollToOffset(snapped + dir);
    },
    [scrollToOffset]
  );

  // Horizontal mouse-wheel & trackpad scrolling (lets vertical page scroll pass through)
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const useHorizontal = absX > 1.5 && absX >= absY * 0.65;
      const useShiftVertical = e.shiftKey && absY > 1;

      if (!useHorizontal && !useShiftVertical) return;

      e.preventDefault();
      const rawDelta = useHorizontal ? e.deltaX : e.deltaY;
      const cardDelta = rawDelta / (metrics.spacing * 1.15);
      targetOffsetRef.current += cardDelta;
      startAnimation();

      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
      }
      wheelSnapTimerRef.current = window.setTimeout(() => {
        scrollToOffset(Math.round(targetOffsetRef.current));
      }, 150);
    },
    [metrics.spacing, scrollToOffset, startAnimation]
  );

  // Click-and-drag + touch swipe with momentum & snap
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button[data-gallery-nav]')) return;

    draggingRef.current = true;
    didDragRef.current = false;
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    startOffsetRef.current = currentOffsetRef.current;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;

    if (wheelSnapTimerRef.current !== null) {
      window.clearTimeout(wheelSnapTimerRef.current);
      wheelSnapTimerRef.current = null;
    }
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || pointerIdRef.current !== e.pointerId) return;

      const dx = e.clientX - startXRef.current;
      if (Math.abs(dx) > 6) {
        didDragRef.current = true;
      }

      const now = performance.now();
      const dt = Math.max(8, now - lastTimeRef.current);
      velocityRef.current = (e.clientX - lastXRef.current) / dt; // px/ms
      lastXRef.current = e.clientX;
      lastTimeRef.current = now;

      const nextOffset = startOffsetRef.current - dx / metrics.spacing;
      currentOffsetRef.current = nextOffset;
      targetOffsetRef.current = nextOffset;
      setOffset(nextOffset);
    },
    [metrics.spacing]
  );

  const endDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || pointerIdRef.current !== e.pointerId) return;
      draggingRef.current = false;
      pointerIdRef.current = null;

      // Apply subtle momentum projection before snapping to nearest card
      const momentumCards = -(velocityRef.current * 260) / metrics.spacing;
      const projected = Math.round(currentOffsetRef.current + Math.max(-2, Math.min(2, momentumCards)));
      scrollToOffset(projected);

      if (didDragRef.current) {
        window.setTimeout(() => {
          didDragRef.current = false;
        }, 60);
      }
    },
    [metrics.spacing, scrollToOffset]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      }
    },
    [handleStep]
  );

  const activeIndex = normalizeIndex(offset, count);
  const progressPercent = count > 1 ? (activeIndex / (count - 1)) * 100 : 100;

  return (
    <div className="relative w-full">
      {/* 3D Curved Showroom Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="3D curved carousel"
        aria-label={`${collectionName} curved blouse gallery`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onKeyDown={handleKeyDown}
        className="relative w-full cursor-grab overflow-x-clip overflow-y-visible select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]/50 active:cursor-grabbing"
        style={{
          height: `${metrics.stageHeight}px`,
          perspective: `${metrics.perspective}px`,
          perspectiveOrigin: '50% 48%',
          touchAction: 'pan-y',
        }}
      >
        {/* Subtle curved showroom floor shadow */}
        <div
          className="pointer-events-none absolute bottom-3 left-1/2 h-10 w-[82%] max-w-4xl -translate-x-1/2 rounded-[100%]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(176,141,87,0.18) 0%, rgba(217,199,173,0.12) 45%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        {/* Prev / Next Luxury Navigation Arrows */}
        <button
          type="button"
          data-gallery-nav="prev"
          onClick={() => handleStep(-1)}
          aria-label={`Previous design in ${collectionName}`}
          className="absolute left-2 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#B08D57]/55 bg-[#F8F5EF]/90 text-[#28231F] shadow-md backdrop-blur-md transition-all hover:scale-105 hover:border-[#722F43] hover:bg-[#722F43] hover:text-[#F8F5EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] sm:left-4 sm:h-11 sm:w-11"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          data-gallery-nav="next"
          onClick={() => handleStep(1)}
          aria-label={`Next design in ${collectionName}`}
          className="absolute right-2 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#B08D57]/55 bg-[#F8F5EF]/90 text-[#28231F] shadow-md backdrop-blur-md transition-all hover:scale-105 hover:border-[#722F43] hover:bg-[#722F43] hover:text-[#F8F5EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] sm:right-4 sm:h-11 sm:w-11"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Curved 3D Card Ring */}
        <div
          className="relative flex h-full w-full items-center justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {items.map((item, idx) => {
            const delta = wrapDelta(idx - offset, count);
            const absDelta = Math.abs(delta);

            // Virtual windowing for scalability up to 50 designs per collection
            if (absDelta > 3.6) return null;

            const isCenter = absDelta < 0.35;
            const rotateY = Math.max(-50, Math.min(50, -delta * metrics.rotateStep));
            const translateX = delta * metrics.spacing;
            const translateZ = -Math.pow(absDelta, 1.25) * metrics.depthStep;
            const scale = Math.max(0.72, 1 - absDelta * metrics.scaleStep);
            const opacity = Math.max(0.38, 1 - absDelta * 0.2);
            const zIndex = Math.round(20 - absDelta * 4);

            const handleCardClick = () => {
              if (didDragRef.current) return;
              if (!isCenter) {
                scrollToOffset(offset + delta);
                return;
              }
              if (item.status === 'active' && item.productRef) {
                onSelectProduct(item.productRef);
              }
            };

            return (
              <div
                key={item.slotId}
                onClick={handleCardClick}
                className="absolute left-1/2 top-1/2 will-change-transform"
                style={{
                  width: `${metrics.cardWidth}px`,
                  height: `${metrics.cardHeight}px`,
                  marginLeft: `${-metrics.cardWidth / 2}px`,
                  marginTop: `${-metrics.cardHeight / 2}px`,
                  transform: `translate3d(${translateX.toFixed(1)}px, 0px, ${translateZ.toFixed(
                    1
                  )}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                  opacity,
                  zIndex,
                  transformStyle: 'preserve-3d',
                  cursor: item.status === 'active' || !isCenter ? 'pointer' : 'default',
                }}
              >
                {item.status === 'active' && item.productRef ? (
                  <article
                    className={`group flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] border bg-gradient-to-b from-[#F8F5EF] to-[#E8DCC8]/50 transition-shadow duration-300 ${
                      isCenter
                        ? 'border-[#B08D57] shadow-[0_24px_50px_-14px_rgba(40,35,31,0.28)]'
                        : 'border-[#D9C7AD] shadow-[0_14px_30px_-14px_rgba(40,35,31,0.18)]'
                    }`}
                  >
                    <div className="relative flex-1 overflow-hidden bg-[#E8DCC8]/55">
                      <GalleryCardImage item={item} />

                      <span className="absolute left-3 top-3 rounded-full border border-[#F8F5EF]/60 bg-[#F8F5EF]/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#722F43] shadow-xs backdrop-blur-md">
                        Design {item.designNumber}
                      </span>

                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-[#F8F5EF]/45 bg-[#28231F]/70 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.12em] uppercase text-[#F8F5EF] backdrop-blur-sm">
                        {item.productRef?.availableColors.length ?? 15} Shades
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 p-3.5 sm:p-4">
                      <div>
                        <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B08D57]">
                          Design No. {item.designNumber}
                        </span>
                        <h3 className="font-editorial text-lg font-semibold leading-snug text-[#28231F] sm:text-xl">
                          {item.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!didDragRef.current && item.productRef) {
                            onSelectProduct(item.productRef);
                          }
                        }}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#722F43] px-3 py-2 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
                      >
                        <span>View Design</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ) : (
                  <div
                    aria-label={`Design ${item.designNumber} coming soon`}
                    className={`flex h-full w-full flex-col items-center justify-center rounded-[1.5rem] border border-dashed bg-gradient-to-b from-[#F8F5EF]/95 to-[#E8DCC8]/40 px-5 text-center ${
                      isCenter
                        ? 'border-[#B08D57]/80 shadow-[0_18px_38px_-16px_rgba(40,35,31,0.16)]'
                        : 'border-[#D9C7AD] shadow-[0_10px_24px_-16px_rgba(40,35,31,0.12)]'
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#B08D57]/40 bg-[#F8F5EF] text-[#B08D57]">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <span className="mt-4 text-[10px] font-semibold tracking-[0.24em] uppercase text-[#B08D57]">
                      Design No. {item.designNumber}
                    </span>
                    <p className="font-editorial mt-2 text-xl font-medium text-[#28231F]/75">
                      Design Coming Soon
                    </p>
                    <span className="mt-3 rounded-full border border-[#D9C7AD] bg-[#F8F5EF]/80 px-3 py-1 text-[10px] tracking-[0.16em] uppercase text-[#28231F]/55">
                      Reserved Slot
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Collection-Level Progress Indicator */}
      <div className="mx-auto mt-3 flex max-w-md items-center gap-3 px-4">
        <span className="shrink-0 whitespace-nowrap text-right font-mono text-[11px] text-[#722F43]">
          {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
        <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-[#D9C7AD]/70">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[#B08D57] transition-all duration-300 ease-out"
            style={{ width: `${Math.max(16, progressPercent)}%` }}
          />
        </div>
        <span className="hidden text-[10px] tracking-[0.16em] uppercase text-[#28231F]/50 sm:inline">
          Drag · Scroll · Swipe
        </span>
      </div>
    </div>
  );
}
