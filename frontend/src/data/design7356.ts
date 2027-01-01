import type { ColorSwatch, ProductConfig, ProductionDayBooking } from '../types/boutique';

/**
 * Exact 15 selectable blouse fabric shades specified for Design 7356.
 * Ordered as specified in the Diya Boutique customisation specification.
 */
export const DESIGN_7356_COLORS: ColorSwatch[] = [
  { id: 'wine', name: 'Wine', hex: '#722F43', silkTone: 'deep' },
  { id: 'maroon', name: 'Maroon', hex: '#800020', silkTone: 'deep' },
  { id: 'bridal-red', name: 'Bridal Red', hex: '#C51E32', silkTone: 'rich' },
  { id: 'ruby-red', name: 'Ruby Red', hex: '#9B111E', silkTone: 'deep' },
  { id: 'rani-pink', name: 'Rani Pink', hex: '#D81B70', silkTone: 'rich' },
  { id: 'blush-pink', name: 'Blush Pink', hex: '#E8A1AD', silkTone: 'pastel' },
  { id: 'peach', name: 'Peach', hex: '#F2B49B', silkTone: 'pastel' },
  { id: 'mustard', name: 'Mustard', hex: '#C49A27', silkTone: 'gold' },
  { id: 'antique-gold', name: 'Antique Gold', hex: '#B08D57', silkTone: 'gold' },
  { id: 'emerald-green', name: 'Emerald Green', hex: '#087A55', silkTone: 'rich' },
  { id: 'bottle-green', name: 'Bottle Green', hex: '#174A36', silkTone: 'deep' },
  { id: 'teal', name: 'Teal', hex: '#168B89', silkTone: 'rich' },
  { id: 'royal-blue', name: 'Royal Blue', hex: '#2452A4', silkTone: 'rich' },
  { id: 'navy-blue', name: 'Navy Blue', hex: '#17264F', silkTone: 'dark' },
  { id: 'black', name: 'Black', hex: '#202020', silkTone: 'dark' },
];

/**
 * Admin-ready product configuration for Design 7356.
 * Future backend phases will fetch and mutate this schema via Express + Prisma + PostgreSQL.
 */
export const DESIGN_7356_CONFIG: ProductConfig = {
  productId: 'diya-blouse-7356',
  designNumber: '7356',
  name: 'Designer Aari Work Blouse',
  subtitle: 'Signature Back-Neck Zari & Hand-Beaded Silk Couture',
  category: 'Aari Work & Bridal Blouses',
  description:
    'Hand-finished in our Vellore atelier, Design 7356 pairs lustrous silk brocade with an architectural V-back antique zari border, delicate gold piping, and hand-tacked Aari bead embellishments. Customise the base silk shade while preserving every original zari motif and golden detail.',
  craftDetails: [
    'Pure silk-brocade weave with preserved antique gold zari border',
    'Hand-applied Aari bead and stone accents across sleeves and back',
    'Structured deep-back silhouette with braided gold neckline piping',
    'Tailored lining and reinforced seam allowances for bespoke fitting',
  ],
  fabricType: 'Banarasi Silk Brocade with Pure Cotton Mulmul Lining',
  embroideryType: 'Hand-Tacked Aari Beadwork & Antique Gold Zari Border',
  basePriceInr: 6850,
  active: true,
  images: [
    {
      id: '7356-main-back',
      url: '/assets/design-7356-master.webp',
      fabricMaskUrl: '/assets/design-7356-fabric-mask.png',
      embroideryMaskUrl: '/assets/design-7356-embroidery-mask.png',
      alt: 'Diya Boutique Design 7356 Designer Aari Work Blouse featuring antique gold zari back border and sleeve work',
    },
  ],
  availableColors: DESIGN_7356_COLORS,
  defaultColorId: 'wine',
  minimumWorkingDays: 6,
  dailyProductionCapacity: 3,
  workingDays: [1, 2, 3, 4, 5, 6], // Monday to Saturday; Sundays closed
  holidayDates: [
    '2026-12-25', // Boutique Christmas Holiday (demo)
    '2027-01-01', // New Year Holiday (demo)
    '2027-01-14', // Pongal Festival Break (demo)
    '2027-01-15', // Mattu Pongal Break (demo)
  ],
  estimatedShippingDays: 3,
};

export const BOUTIQUE_COLLECTIONS = [
  {
    id: 'aari-work',
    title: 'Aari Work Blouses',
    tag: 'Signature Craft',
    description:
      'Fine needle-tacked beads, zardosi threads, and traditional Tamil bridal motifs crafted frame by frame in Vellore.',
    accent: '#722F43',
    featuredDesign: '7356',
  },
  {
    id: 'bridal-blouses',
    title: 'Bridal Blouses',
    tag: 'Muhurtham Couture',
    description:
      'Heirloom Kanjivaram pairings with temple borders, kasu work, and custom-dyed silk matched to your wedding saree.',
    accent: '#B08D57',
    featuredDesign: '7356',
  },
  {
    id: 'designer-blouses',
    title: 'Designer Blouses',
    tag: 'Editorial Cuts',
    description:
      'Sculpted necklines, architectural backs, and balanced zari placement tailored for reception and festive evenings.',
    accent: '#174A36',
    featuredDesign: '7356',
  },
  {
    id: 'customised-blouses',
    title: 'Customised Blouses',
    tag: '15 Bespoke Shades',
    description:
      'Preview your exact Aari design across 15 curated silk colours before our artisans cut a single metre of fabric.',
    accent: '#2452A4',
    featuredDesign: '7356',
  },
];

export const SIZE_OPTIONS = [
  { label: '32 (XS)', chest: '32"' },
  { label: '34 (S)', chest: '34"' },
  { label: '36 (M)', chest: '36"' },
  { label: '38 (L)', chest: '38"' },
  { label: '40 (XL)', chest: '40"' },
  { label: '42 (XXL)', chest: '42"' },
];

/**
 * Generates realistic demo production queue bookings relative to a reference date
 * so the demo always demonstrates full 3/3 slot rollover and holiday awareness.
 */
export function buildDemoProductionQueue(referenceDateStr: string): ProductionDayBooking[] {
  const base = new Date(`${referenceDateStr}T00:00:00`);
  const format = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const bookings: ProductionDayBooking[] = [];
  const offsets = [0, 1, 2, 3, 4, 5];
  const slotPatterns = [3, 3, 2, 3, 1, 0];

  offsets.forEach((offset, idx) => {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const iso = format(d);
    const slots = slotPatterns[idx] ?? 0;
    bookings.push({
      date: iso,
      bookedSlots: slots,
      orderRefs: Array.from({ length: slots }, (_, i) => `DB-2026-${7340 + idx * 3 + i}`),
    });
  });

  return bookings;
}
