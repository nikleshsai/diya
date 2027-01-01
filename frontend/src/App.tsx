import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CinematicIntro } from './components/CinematicIntro';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { CustomAariCollectionPage } from './components/CustomAariCollectionPage';
import { ProductCustomisationPage } from './components/ProductCustomisationPage';
import { CartDrawer } from './components/CartDrawer';
import { OrderCheckoutModal } from './components/OrderCheckoutModal';
import { OrderReceiptModal } from './components/OrderReceiptModal';
import { ArtisanOrderView } from './components/ArtisanOrderView';
import { DESIGN_7356_CONFIG, buildDemoProductionQueue } from './data/design7356';
import { getCustomAariProducts } from './data/customAariCollection';
import {
  fetchArtisanOrderByRef,
  fetchLiveCollections,
  fetchLiveDesigns,
  fetchMasterColorPalette,
  type BackendDesignRow,
} from './services/boutiqueApi';
import { calculateProductionEstimate, toIsoDate } from './engine/productionScheduler';
import { useInputEnvironment } from './hooks/useInputEnvironment';
import type { BoutiquePage, CartItem, ColorSwatch, DemoOrder, OrderStatus, ProductConfig } from './types/boutique';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

export function App() {
  const inputEnv = useInputEnvironment();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isMobile = useMediaQuery('(max-width: 767px)');

  const customAariProducts = useMemo(() => getCustomAariProducts(), []);

  // Expose mode softly for debugging/accessibility checks
  void inputEnv;

  const initialArtisanRef = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('artisanOrder');
  }, []);

  // Plays once per page load/refresh, never restarts on in-app navigation (skipped when scanning QR)
  const [showIntro, setShowIntro] = useState<boolean>(() => !initialArtisanRef);
  const [currentPage, setCurrentPage] = useState<BoutiquePage>(() =>
    initialArtisanRef ? 'artisan' : 'home'
  );
  const [activeProduct, setActiveProduct] = useState<ProductConfig>(DESIGN_7356_CONFIG);
  const [productReturnPage, setProductReturnPage] = useState<'home' | 'custom-aari'>('home');
  const [initialColorId, setInitialColorId] = useState<string | undefined>('wine');
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<DemoOrder | null>(null);
  const [focusedArtisanOrderRef, setFocusedArtisanOrderRef] = useState<string | null>(
    initialArtisanRef
  );
  const [masterColors, setMasterColors] = useState<ColorSwatch[] | undefined>(undefined);
  const [backendDesignsByNum, setBackendDesignsByNum] = useState<Record<string, BackendDesignRow>>({});
  const [collectionNumById, setCollectionNumById] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    fetchMasterColorPalette().then((res) => {
      if (!cancelled && res.connected && res.shades.length > 0) {
        setMasterColors(res.shades);
      }
    });
    fetchLiveCollections().then((cols) => {
      if (!cancelled && cols.length > 0) {
        const cMap: Record<string, string> = {};
        for (const c of cols) {
          cMap[c.id] = c.collection_code.replace(/^COL-/i, '').padStart(2, '0');
        }
        setCollectionNumById(cMap);
      }
    });
    fetchLiveDesigns().then((rows) => {
      if (!cancelled && rows.length > 0) {
        const map: Record<string, BackendDesignRow> = {};
        for (const row of rows) map[row.design_number] = row;
        setBackendDesignsByNum(map);
      }
    });
    if (initialArtisanRef) {
      fetchArtisanOrderByRef(initialArtisanRef).then((loaded) => {
        if (cancelled || !loaded) return;
        setDemoOrders((prev) => {
          if (prev.some((o) => o.orderRef === loaded.orderRef)) return prev;
          return [loaded, ...prev];
        });
      });
    }
    return () => {
      cancelled = true;
    };
  }, [initialArtisanRef]);

  const designIdMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const [num, row] of Object.entries(backendDesignsByNum)) {
      out[num] = row.id;
    }
    return out;
  }, [backendDesignsByNum]);

  const syncedCustomAariProducts = useMemo(() => {
    const merged = customAariProducts
      .map((p) => {
        const live = backendDesignsByNum[p.designNumber];
        if (!live) return p;
        if (live.availability_status !== 'available') return null;
        return {
          ...p,
          basePriceInr: Number(live.price_inr),
          minimumWorkingDays: live.minimum_work_duration,
          description: live.description || p.description,
          availableColors:
            masterColors && masterColors.length > 0 ? masterColors : p.availableColors,
        };
      })
      .filter((p): p is ProductConfig => p !== null);

    // Also include any newly added Admin designs from backend not in the static 10 custom-aari files
    const existingNums = new Set(merged.map((p) => p.designNumber));
    existingNums.add('7356');
    for (const live of Object.values(backendDesignsByNum)) {
      if (existingNums.has(live.design_number) || live.availability_status !== 'available') {
        continue;
      }
      merged.push({
        productId: live.id,
        designNumber: live.design_number,
        name: live.name,
        subtitle: 'Bespoke Hand-Embroidered Aari Couture',
        category: 'Custom Aari Work',
        collectionNumber: collectionNumById[live.collection_id] || '01',
        description: live.description || 'Hand-crafted Aari work blouse.',
        craftDetails: [
          'Traditional Aari & zari embroidery preserved across all custom shades',
          'Tailored lining and reinforced seam allowances',
        ],
        fabricType: 'Pure Silk / Silk Brocade',
        embroideryType: 'Traditional Hand-Tacked Aari & Zari Work',
        basePriceInr: Number(live.price_inr),
        active: true,
        images: [
          {
            id: `${live.design_number}-main`,
            url: live.main_image_url,
            fabricMaskUrl: live.fabric_mask_url || 'auto',
            embroideryMaskUrl: live.embroidery_mask_url || 'auto',
            autoSegment: !live.fabric_mask_url || live.fabric_mask_url === 'auto',
            alt: `Diya Boutique ${live.name} Design ${live.design_number}`,
          },
        ],
        availableColors: masterColors && masterColors.length > 0 ? masterColors : DESIGN_7356_CONFIG.availableColors,
        defaultColorId: 'wine',
        minimumWorkingDays: live.minimum_work_duration,
        dailyProductionCapacity: 3,
        workingDays: DESIGN_7356_CONFIG.workingDays,
        holidayDates: DESIGN_7356_CONFIG.holidayDates,
        estimatedShippingDays: DESIGN_7356_CONFIG.estimatedShippingDays,
      });
    }
    return merged;
  }, [customAariProducts, backendDesignsByNum, masterColors, collectionNumById]);

  const syncedActiveProduct = useMemo(() => {
    const live = backendDesignsByNum[activeProduct.designNumber];
    if (!live) return activeProduct;
    return {
      ...activeProduct,
      basePriceInr: Number(live.price_inr),
      minimumWorkingDays: live.minimum_work_duration,
      description: live.description || activeProduct.description,
    };
  }, [activeProduct, backendDesignsByNum]);
  const [demoOrders, setDemoOrders] = useState<DemoOrder[]>(() => {
    const today = toIsoDate(new Date());
    const queue = buildDemoProductionQueue(today);
    const est = calculateProductionEstimate(DESIGN_7356_CONFIG, queue, today);
    const sampleColor = DESIGN_7356_CONFIG.availableColors[0];
    return [
      {
        orderRef: 'DB-DEMO-7356',
        customerRef: 'CUST-101',
        createdAtIso: new Date().toISOString(),
        items: [
          {
            id: 'seed-7356',
            productId: DESIGN_7356_CONFIG.productId,
            designNumber: DESIGN_7356_CONFIG.designNumber,
            productName: DESIGN_7356_CONFIG.name,
            selectedColor: sampleColor,
            size: '36 (M)',
            measurementMode: 'Standard Boutique Size',
            estimatedCompletionDate: est.estimatedCompletionDate,
            estimatedDeliveryDate: est.estimatedDeliveryDate,
            priceInr: DESIGN_7356_CONFIG.basePriceInr,
            quantity: 1,
          },
        ],
        customer: { name: 'Demo Customer', phone: '9000000000' },
        additionalRequirements: 'Match antique gold zari border with bridal saree.',
        stylePresets: ['Elbow Sleeve', 'Deep Back Neck'],
        subtotalInr: DESIGN_7356_CONFIG.basePriceInr,
        paymentStatus: 'Pending (Demo — Pay at Boutique)',
        estimatedCompletionDate: est.estimatedCompletionDate,
        estimatedDeliveryDate: est.estimatedDeliveryDate,
        status: 'In Progress',
        qrPayload: 'https://diyaboutique.demo/order/DB-DEMO-7356',
      },
    ];
  });

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleNavigateHome = useCallback(
    (sectionId?: string) => {
      if (currentPage !== 'home') {
        setCurrentPage('home');
        setPendingSectionId(sectionId ?? 'hero');
        return;
      }

      if (!sectionId || sectionId === 'hero') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    },
    [currentPage, reducedMotion]
  );

  useEffect(() => {
    if (currentPage === 'home' && pendingSectionId) {
      const timer = window.setTimeout(() => {
        if (pendingSectionId === 'hero') {
          window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        } else {
          const el = document.getElementById(pendingSectionId);
          if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
        setPendingSectionId(null);
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [currentPage, pendingSectionId, reducedMotion]);

  const handleNavigateProduct = useCallback((colorId?: string) => {
    setActiveProduct(DESIGN_7356_CONFIG);
    setProductReturnPage('home');
    setInitialColorId(colorId ?? 'wine');
    setCurrentPage('product');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigateCustomAari = useCallback(() => {
    setCurrentPage('custom-aari');
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

  const handleSelectCustomAariProduct = useCallback((product: ProductConfig) => {
    setActiveProduct(product);
    setProductReturnPage('custom-aari');
    setInitialColorId(undefined);
    setCurrentPage('product');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleAddToCart = useCallback((item: CartItem) => {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (existing) =>
          existing.productId === item.productId &&
          existing.selectedColor.id === item.selectedColor.id &&
          existing.size === item.size &&
          existing.measurementMode === item.measurementMode
      );
      if (existingIdx >= 0) {
        return prev.map((entry, idx) =>
          idx === existingIdx ? { ...entry, quantity: entry.quantity + 1 } : entry
        );
      }
      return [...prev, item];
    });
  }, []);

  const handleUpdateQuantity = useCallback((id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleOrderConfirmed = useCallback((order: DemoOrder) => {
    setDemoOrders((prev) => [order, ...prev]);
    setCartItems([]);
    setCheckoutOpen(false);
    setReceiptOrder(order);
  }, []);

  const handleOpenArtisanView = useCallback((orderRef?: string) => {
    setReceiptOrder(null);
    setFocusedArtisanOrderRef(orderRef ?? null);
    setCurrentPage('artisan');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleUpdateOrderStatus = useCallback((orderRef: string, status: OrderStatus) => {
    setDemoOrders((prev) =>
      prev.map((order) => (order.orderRef === orderRef ? { ...order, status } : order))
    );
  }, []);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F8F5EF] text-[#28231F]">
      <AnimatePresence>
        {showIntro && (
          <CinematicIntro
            onComplete={handleIntroComplete}
            reducedMotion={reducedMotion}
          />
        )}
      </AnimatePresence>

      <Navbar
        currentPage={currentPage}
        activeNavSection={
          currentPage === 'custom-aari' ||
          (currentPage === 'product' && productReturnPage === 'custom-aari')
            ? 'custom-aari'
            : currentPage === 'product'
              ? 'product'
              : 'home'
        }
        onNavigateHome={handleNavigateHome}
        onNavigateProduct={() => handleNavigateProduct()}
        onNavigateCustomAari={handleNavigateCustomAari}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <AnimatePresence mode="wait">
        {currentPage === 'home' ? (
          <motion.div
            key="home-page"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <HomePage
              onNavigateProduct={handleNavigateProduct}
              onReplayIntro={() => setShowIntro(true)}
              introActive={showIntro}
              reducedMotion={reducedMotion}
              isMobile={isMobile}
            />
          </motion.div>
        ) : currentPage === 'custom-aari' ? (
          <motion.div
            key="custom-aari-page"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
          >
            <CustomAariCollectionPage
              products={syncedCustomAariProducts}
              onSelectProduct={handleSelectCustomAariProduct}
              onBackHome={() => handleNavigateHome('hero')}
              reducedMotion={reducedMotion}
            />
          </motion.div>
        ) : currentPage === 'artisan' ? (
          <motion.div
            key="artisan-page"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <ArtisanOrderView
              orders={demoOrders}
              focusedOrderRef={focusedArtisanOrderRef}
              onUpdateStatus={handleUpdateOrderStatus}
              onBackHome={() => handleNavigateHome('hero')}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`product-page-${activeProduct.productId}`}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <ProductCustomisationPage
              product={syncedActiveProduct}
              masterColors={masterColors}
              initialColorId={initialColorId}
              backLabel={
                productReturnPage === 'custom-aari'
                  ? 'Back to Custom Aari Work'
                  : 'Back to Boutique'
              }
              onBackHome={() =>
                productReturnPage === 'custom-aari'
                  ? handleNavigateCustomAari()
                  : handleNavigateHome('hero')
              }
              onAddToCart={handleAddToCart}
              onOpenCart={() => setCartOpen(true)}
              reducedMotion={reducedMotion}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onNavigateProduct={() => handleNavigateProduct()}
        onProceedToCheckout={() => setCheckoutOpen(true)}
        onOpenArtisanView={() => handleOpenArtisanView()}
      />

      <OrderCheckoutModal
        open={checkoutOpen}
        items={cartItems}
        designIdMap={designIdMap}
        onCancel={() => setCheckoutOpen(false)}
        onOrderConfirmed={handleOrderConfirmed}
      />

      <OrderReceiptModal
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
        onOpenArtisanView={(ref) => handleOpenArtisanView(ref)}
      />
    </div>
  );
}

export default App;
