import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Grid3X3, Sparkles, X } from 'lucide-react';
import {
  getCustomAariCollections,
  type AariCollectionItem,
  type AariCollectionSection,
} from '../data/customAariCollection';
import { getBannerCroppedCardUrl } from '../engine/autoBlouseSegmenter';
import { CurvedAariGallery } from './CurvedAariGallery';
import type { ProductConfig } from '../types/boutique';

interface CustomAariCollectionPageProps {
  products: ProductConfig[];
  onSelectProduct: (product: ProductConfig) => void;
  onBackHome: () => void;
  reducedMotion: boolean;
}

function ModalDesignThumb({ item }: { item: AariCollectionItem }) {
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
        /* fallback cleanly */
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
      className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
    />
  );
}

interface CollectionGridModalProps {
  collection: AariCollectionSection | null;
  onClose: () => void;
  onSelectProduct: (product: ProductConfig) => void;
}

function CollectionGridModal({ collection, onClose, onSelectProduct }: CollectionGridModalProps) {
  useEffect(() => {
    if (!collection) return;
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
  }, [collection, onClose]);

  return (
    <AnimatePresence>
      {collection && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#28231F]/45 backdrop-blur-xs"
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={`${collection.name} — ${collection.rangeLabel}`}
            className="fixed inset-4 z-50 mx-auto flex max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-[#B08D57]/45 bg-[#F8F5EF] shadow-2xl sm:inset-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#D9C7AD]/75 bg-[#E8DCC8]/40 px-6 py-5 sm:px-8">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#B08D57]">
                  {collection.rangeLabel} · {collection.activeCount} Available ·{' '}
                  {collection.placeholderCount} Coming Soon
                </span>
                <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#28231F] sm:text-4xl">
                  {collection.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close collection grid"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Responsive Grid */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-8">
              <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
                {collection.items.map((item) =>
                  item.status === 'active' && item.productRef ? (
                    <article
                      key={item.slotId}
                      className="group flex flex-col overflow-hidden rounded-[1.35rem] border border-[#B08D57]/60 bg-gradient-to-b from-[#F8F5EF] to-[#E8DCC8]/45 shadow-sm transition-shadow hover:shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(item.productRef!);
                        }}
                        className="relative aspect-[4/4.4] w-full overflow-hidden bg-[#E8DCC8]/50 text-left"
                      >
                        <ModalDesignThumb item={item} />
                        <span className="absolute left-3 top-3 rounded-full bg-[#F8F5EF]/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#722F43] backdrop-blur-md">
                          No. {item.designNumber}
                        </span>
                      </button>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#B08D57]">
                            Design No. {item.designNumber}
                          </span>
                          <h3 className="font-editorial mt-1 text-lg font-semibold text-[#28231F]">
                            {item.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(item.productRef!);
                          }}
                          className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#722F43] px-3 py-2 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
                        >
                          <span>View Design</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ) : (
                    <div
                      key={item.slotId}
                      className="flex aspect-[4/5.2] flex-col items-center justify-center rounded-[1.35rem] border border-dashed border-[#D9C7AD] bg-[#E8DCC8]/25 p-4 text-center"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#B08D57]/35 bg-[#F8F5EF] text-[#B08D57]">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <span className="mt-3 text-[10px] font-semibold tracking-[0.22em] uppercase text-[#B08D57]">
                        Design No. {item.designNumber}
                      </span>
                      <p className="font-editorial mt-1.5 text-lg font-medium text-[#28231F]/70">
                        Design Coming Soon
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function CustomAariCollectionPage({
  products,
  onSelectProduct,
  onBackHome,
  reducedMotion,
}: CustomAariCollectionPageProps) {
  const collections = useMemo(() => {
    const base = getCustomAariCollections();
    const productByNum = new Map<string, ProductConfig>();
    for (const p of products) {
      productByNum.set(p.designNumber, p);
      // Also allow unpadded lookup e.g. '10' -> '010'
      const parsed = Number.parseInt(p.designNumber, 10);
      if (!Number.isNaN(parsed)) {
        productByNum.set(String(parsed).padStart(3, '0'), p);
      }
    }

    const placedNums = new Set<string>();

    const updated = base.map((col) => {
      // Collect all products belonging to this collection
      const baseDesignNums = new Set(
        col.items.filter((i) => i.status === 'active').map((i) => i.designNumber)
      );
      const colProducts = products.filter((p) => {
        if (p.designNumber === '7356') return false;
        if (baseDesignNums.has(p.designNumber)) return true;
        const targetCol = (p.collectionNumber || '').padStart(2, '0');
        if (targetCol === col.number) return true;
        const numVal = Number.parseInt(p.designNumber, 10);
        return (
          !targetCol &&
          !Number.isNaN(numVal) &&
          numVal >= col.startDesignNumber &&
          numVal <= col.endDesignNumber
        );
      });

      let highestNum = col.startDesignNumber + 5; // Minimum 6 slots (1 active + 5 placeholders)
      for (const p of colProducts) {
        const n = Number.parseInt(p.designNumber, 10);
        if (!Number.isNaN(n) && n >= col.startDesignNumber && n <= col.endDesignNumber) {
          if (n > highestNum) highestNum = n;
        }
      }

      const items: AariCollectionItem[] = [];
      for (let num = col.startDesignNumber; num <= highestNum; num++) {
        const padded = String(num).padStart(3, '0');
        const matched = productByNum.get(padded) ?? productByNum.get(String(num));
        if (matched && !placedNums.has(matched.designNumber)) {
          placedNums.add(matched.designNumber);
          items.push({
            slotId: `${col.id}-slot-${padded}`,
            collectionId: col.id,
            designNumber: matched.designNumber,
            title: matched.name || 'Custom Aari Work Blouse',
            imagePath: matched.images[0]?.url || '/assets/design-7356-master.webp',
            sourceFileName: null,
            status: 'active',
            productRef: matched,
          });
        } else {
          items.push({
            slotId: `${col.id}-placeholder-${padded}`,
            collectionId: col.id,
            designNumber: padded,
            title: 'Design Coming Soon',
            imagePath: null,
            sourceFileName: null,
            status: 'placeholder',
            productRef: null,
          });
        }
      }

      const activeCount = items.filter((i) => i.status === 'active').length;
      return {
        ...col,
        items,
        activeCount,
        placeholderCount: items.length - activeCount,
      };
    });

    return updated;
  }, [products]);
  const [modalCollection, setModalCollection] = useState<AariCollectionSection | null>(null);

  const totalActive = collections.reduce((sum, c) => sum + c.activeCount, 0);
  const totalPlaceholders = collections.reduce((sum, c) => sum + c.placeholderCount, 0);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F8F5EF] pb-24 pt-6 sm:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Top Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7AD]/60 pb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium tracking-[0.16em] uppercase text-[#28231F]/80 transition-colors hover:text-[#722F43]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>

          <div className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.2em] uppercase text-[#B08D57]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              10 Collections · {totalActive} Active · {totalPlaceholders} Coming Soon
            </span>
          </div>
        </div>

        {/* Editorial Header */}
        <motion.header
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/60 px-4 py-1.5 text-[11px] font-semibold tracking-[0.24em] uppercase text-[#722F43]">
            3D Curved Showroom · Designs 001–500
          </span>
          <h1 className="font-editorial mt-4 text-4xl font-semibold leading-tight text-[#28231F] sm:text-5xl lg:text-6xl">
            Custom Aari Work{' '}
            <span className="italic font-normal text-[#722F43]">Collections</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#28231F]/75 sm:text-base">
            Explore ten independent curved galleries spanning 500 future Aari blouse positions.
            Drag, swipe, or scroll horizontally inside any collection, and click an active blouse
            design to open its 15-colour fabric customisation studio.
          </p>
        </motion.header>
      </div>

      {/* 10 Independent 3D Curved Collection Sections */}
      <div className="mt-14 space-y-20 sm:space-y-24">
        {collections.map((collection, sectionIndex) => (
          <section
            key={collection.id}
            id={collection.id}
            aria-labelledby={`${collection.id}-heading`}
            className="border-t border-[#D9C7AD]/60 pt-12 first:border-t-0 first:pt-0"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full border border-[#B08D57]/45 bg-[#E8DCC8]/65 px-3 py-1 text-[10px] font-semibold tracking-[0.22em] uppercase text-[#722F43]">
                      {collection.rangeLabel}
                    </span>
                    <span className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#28231F]/55">
                      {collection.activeCount} Design · {collection.placeholderCount} Placeholders ·{' '}
                      {collection.totalCapacity} Total Slots
                    </span>
                  </div>

                  <h2
                    id={`${collection.id}-heading`}
                    className="font-editorial mt-3 text-3xl font-semibold text-[#28231F] sm:text-4xl"
                  >
                    {collection.name}{' '}
                    <span className="italic font-normal text-[#722F43]">
                      · {collection.rangeLabel}
                    </span>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#28231F]/70">
                    {collection.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModalCollection(collection)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-5 py-2.5 text-xs font-medium tracking-[0.16em] uppercase text-[#28231F] transition-all hover:border-[#722F43] hover:bg-[#722F43] hover:text-[#F8F5EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>View All Designs</span>
                </button>
              </div>
            </div>

            {/* Full-bleed Curved 3D Showroom Stage */}
            <div className="mt-6 w-full">
              <CurvedAariGallery
                items={collection.items}
                onSelectProduct={onSelectProduct}
                reducedMotion={reducedMotion}
                collectionName={`${collection.name} (${collection.rangeLabel})`}
              />
            </div>

            {/* Subtle divider accent */}
            {sectionIndex < collections.length - 1 && (
              <div className="mx-auto mt-10 flex max-w-7xl justify-center px-4">
                <div className="h-[1px] w-24 bg-gradient-to-r from-transparent via-[#B08D57]/55 to-transparent" />
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Conventional Responsive Grid Modal for "View All Designs" */}
      <CollectionGridModal
        collection={modalCollection}
        onClose={() => setModalCollection(null)}
        onSelectProduct={onSelectProduct}
      />
    </main>
  );
}
