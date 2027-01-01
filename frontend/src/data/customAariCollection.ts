import customAariEntries from 'virtual:custom-aari';
import type { ProductConfig } from '../types/boutique';
import { DESIGN_7356_COLORS, DESIGN_7356_CONFIG } from './design7356';

/**
 * Optional admin-configurable overrides keyed by designNumber or filename.
 * Allows future admin dashboards to customize working days, capacity, and active status.
 */
export const CUSTOM_AARI_ADMIN_OVERRIDES: Record<
  string,
  Partial<Pick<ProductConfig, 'minimumWorkingDays' | 'dailyProductionCapacity' | 'active' | 'basePriceInr' | 'description'>>
> = {};

export interface AariCollectionItem {
  slotId: string;
  collectionId: string;
  designNumber: string;
  title: string;
  imagePath: string | null;
  sourceFileName: string | null;
  status: 'active' | 'placeholder';
  productRef: ProductConfig | null;
}

export interface AariCollectionSection {
  id: string;
  number: string;
  name: string;
  rangeLabel: string;
  startDesignNumber: number;
  endDesignNumber: number;
  description: string;
  totalCapacity: number;
  activeCount: number;
  placeholderCount: number;
  items: AariCollectionItem[];
}

const COLLECTION_DESCRIPTIONS: string[] = [
  'Signature bridal silhouettes featuring intricate temple borders and hand-tacked antique zari.',
  'Heritage Kanjivaram pairings finished with delicate maggam beads and balanced back necklines.',
  'Lustrous silk brocade compositions enriched with floral Aari vines and golden piping.',
  'Classic South Indian muhurtham motifs crafted frame by frame for heirloom drape.',
  'Refined festive blouses blending traditional zardosi detailing with clean tailored lines.',
  'Editorial back-cut designs accented with subtle kundan stones and fine pearl highlights.',
  'Artisanal sleeve work inspired by classical Vellore weaving and temple geometry.',
  'Contemporary reception pieces retaining timeless hand-embroidered metallic threadwork.',
  'Curated boutique editions designed for seamless pairing across 15 custom silk shades.',
  'Collector-grade Aari couture tailored in limited daily batches for unhurried artistry.',
];

const WORKING_DAYS_VARIATIONS = [5, 6, 7, 6, 8, 5, 7, 6, 8, 7];

function formatDesignNum(num: number): string {
  return String(num).padStart(3, '0');
}

function buildProductConfig(
  fileName: string,
  url: string,
  designNumber: string,
  collectionIndex: number,
  collectionName: string
): ProductConfig {
  const id = `diya-custom-aari-${designNumber}`;
  const overrides =
    CUSTOM_AARI_ADMIN_OVERRIDES[designNumber] ??
    CUSTOM_AARI_ADMIN_OVERRIDES[fileName] ??
    {};

  const minimumWorkingDays =
    overrides.minimumWorkingDays ??
    WORKING_DAYS_VARIATIONS[collectionIndex % WORKING_DAYS_VARIATIONS.length];

  return {
    productId: id,
    designNumber,
    name: 'Custom Aari Work Blouse',
    subtitle: `${collectionName} · Design ${designNumber}`,
    category: 'Custom Aari Work',
    description:
      overrides.description ??
      `Hand-crafted in our Vellore atelier, Design ${designNumber} showcases traditional Aari embroidery tailored to your silhouette. Preview this design across all 15 curated silk shades—recolouring only the blouse fabric while preserving every original embroidery motif and golden accent.`,
    craftDetails: [
      'Original Aari embroidery, zari borders, and beadwork preserved across all 15 shades',
      'Bespoke silk dyeing matched to your saree palette',
      'Structured neckline and sleeve craftsmanship with reinforced piping',
      'Pure cotton mulmul lining with custom fitting allowance',
    ],
    fabricType: 'Pure Silk / Silk Brocade with Cotton Mulmul Lining',
    embroideryType: 'Traditional Hand-Tacked Aari & Zari Work',
    basePriceInr: overrides.basePriceInr ?? 7250,
    active: overrides.active ?? true,
    images: [
      {
        id: `${designNumber}-main`,
        url,
        fabricMaskUrl: 'auto',
        embroideryMaskUrl: 'auto',
        autoSegment: true,
        alt: `Diya Boutique Custom Aari Work Blouse Design ${designNumber}`,
      },
    ],
    availableColors: DESIGN_7356_COLORS,
    defaultColorId: 'wine',
    minimumWorkingDays,
    dailyProductionCapacity: overrides.dailyProductionCapacity ?? 3,
    workingDays: DESIGN_7356_CONFIG.workingDays,
    holidayDates: DESIGN_7356_CONFIG.holidayDates,
    estimatedShippingDays: DESIGN_7356_CONFIG.estimatedShippingDays,
  };
}

/**
 * Returns the 10 unique blouse designs mapped 1-to-1 to Collections 01–10.
 */
export function getCustomAariProducts(): ProductConfig[] {
  return getCustomAariCollections()
    .flatMap((collection) => collection.items)
    .filter((item): item is AariCollectionItem & { productRef: ProductConfig } =>
      item.status === 'active' && Boolean(item.productRef)
    )
    .map((item) => item.productRef);
}

/**
 * Builds 10 independent collections (001–050 through 451–500).
 * Each collection contains exactly ONE unique photograph from custom-aari/
 * plus 5 empty "Design Coming Soon" placeholder slots (60 slots total for the demo).
 */
export function getCustomAariCollections(): AariCollectionSection[] {
  const uniqueEntries = customAariEntries.slice(0, 10);

  return Array.from({ length: 10 }, (_, idx): AariCollectionSection => {
    const startNum = idx * 50 + 1;
    const endNum = (idx + 1) * 50;
    const numStr = String(idx + 1).padStart(2, '0');
    const id = `collection-${numStr}`;
    const name = `Collection ${numStr}`;
    const rangeLabel = `Designs ${formatDesignNum(startNum)}–${formatDesignNum(endNum)}`;

    const entry = uniqueEntries[idx];
    const items: AariCollectionItem[] = [];

    if (entry) {
      const designNumber = formatDesignNum(startNum);
      const productRef = buildProductConfig(entry.fileName, entry.url, designNumber, idx, name);
      items.push({
        slotId: `${id}-slot-1`,
        collectionId: id,
        designNumber,
        title: 'Custom Aari Work Blouse',
        imagePath: entry.url,
        sourceFileName: entry.fileName,
        status: 'active',
        productRef,
      });
    }

    // Add 5 empty placeholder slots per collection
    for (let p = 1; p <= 5; p++) {
      const placeholderDesignNum = formatDesignNum(startNum + p);
      items.push({
        slotId: `${id}-placeholder-${p}`,
        collectionId: id,
        designNumber: placeholderDesignNum,
        title: 'Design Coming Soon',
        imagePath: null,
        sourceFileName: null,
        status: 'placeholder',
        productRef: null,
      });
    }

    const activeCount = items.filter((item) => item.status === 'active').length;
    const placeholderCount = items.length - activeCount;

    return {
      id,
      number: numStr,
      name,
      rangeLabel,
      startDesignNumber: startNum,
      endDesignNumber: endNum,
      description: COLLECTION_DESCRIPTIONS[idx] ?? COLLECTION_DESCRIPTIONS[0],
      totalCapacity: 50,
      activeCount,
      placeholderCount,
      items,
    };
  });
}
