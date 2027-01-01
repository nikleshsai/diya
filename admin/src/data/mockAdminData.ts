import type {
  AariDesignRecord,
  CollectionRecord,
  CustomerRecord,
  NotificationItem,
  OrderRecord,
  ProductionDaySlot,
} from '../types/admin';

/**
 * DEMONSTRATION MOCK DATA ONLY.
 * Every Aari design uses the single centralized Master Colour Library (100 shades).
 */

export const INITIAL_COLLECTIONS: CollectionRecord[] = [
  { id: 'col-01', number: '01', name: 'Collection 01', rangeLabel: 'Designs 001–050', activeDesigns: 2, placeholderSlots: 5, totalCapacity: 50, description: 'Signature bridal silhouettes with temple borders and antique zari.' },
  { id: 'col-02', number: '02', name: 'Collection 02', rangeLabel: 'Designs 051–100', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Heritage Kanjivaram pairings with delicate maggam beadwork.' },
  { id: 'col-03', number: '03', name: 'Collection 03', rangeLabel: 'Designs 101–150', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Silk brocade compositions with floral Aari vines and piping.' },
  { id: 'col-04', number: '04', name: 'Collection 04', rangeLabel: 'Designs 151–200', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Classic South Indian muhurtham motifs crafted frame by frame.' },
  { id: 'col-05', number: '05', name: 'Collection 05', rangeLabel: 'Designs 201–250', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Festive zardosi detailing balanced with clean tailored cuts.' },
  { id: 'col-06', number: '06', name: 'Collection 06', rangeLabel: 'Designs 251–300', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Editorial back-cut designs accented with kundan and pearl work.' },
  { id: 'col-07', number: '07', name: 'Collection 07', rangeLabel: 'Designs 301–350', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Artisanal sleeve compositions inspired by Vellore temple geometry.' },
  { id: 'col-08', number: '08', name: 'Collection 08', rangeLabel: 'Designs 351–400', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Contemporary reception pieces with metallic threadwork.' },
  { id: 'col-09', number: '09', name: 'Collection 09', rangeLabel: 'Designs 401–450', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Curated boutique editions ready for 15 custom silk shades.' },
  { id: 'col-10', number: '10', name: 'Collection 10', rangeLabel: 'Designs 451–500', activeDesigns: 1, placeholderSlots: 5, totalCapacity: 50, description: 'Collector-grade Aari couture crafted in limited daily batches.' },
];

const adminBase =
  ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/').replace(
    /\/+$/,
    ''
  );
const designImg = (file: string) => `${adminBase}/assets/designs/${file}`;

export const INITIAL_DESIGNS: AariDesignRecord[] = [
  { id: 'diya-design-7356', designNumber: '7356', title: 'Designer Aari Work Blouse', description: 'Banarasi silk brocade with V-back antique gold zari border and hand-tacked Aari beads.', collectionId: 'col-01', collectionName: 'Collection 01', availability: 'Available', minimumWorkingDays: 6, basePriceInr: 6850, usesCentralColorLibrary: true, accentHex: '#722F43', imageDataUrl: designImg('design-7356.webp'), addedDate: '2026-12-18' },
  { id: 'diya-design-001', designNumber: '001', title: 'Custom Aari Work Blouse', description: 'Signature bridal Aari embroidery with temple motifs and fine beadwork.', collectionId: 'col-01', collectionName: 'Collection 01', availability: 'Available', minimumWorkingDays: 5, basePriceInr: 7250, usesCentralColorLibrary: true, accentHex: '#087A55', imageDataUrl: designImg('custom-04.jpeg'), addedDate: '2026-12-18' },
  { id: 'diya-design-051', designNumber: '051', title: 'Custom Aari Work Blouse', description: 'Heritage Kanjivaram pairing with delicate maggam beadwork and piping.', collectionId: 'col-02', collectionName: 'Collection 02', availability: 'Available', minimumWorkingDays: 6, basePriceInr: 7450, usesCentralColorLibrary: true, accentHex: '#C51E32', imageDataUrl: designImg('custom-02.jpeg'), addedDate: '2026-12-18' },
  { id: 'diya-design-101', designNumber: '101', title: 'Custom Aari Work Blouse', description: 'Floral Aari vines across sleeves and back neckline with golden zari.', collectionId: 'col-03', collectionName: 'Collection 03', availability: 'Available', minimumWorkingDays: 7, basePriceInr: 7900, usesCentralColorLibrary: true, accentHex: '#2452A4', imageDataUrl: designImg('custom-03.jpeg'), addedDate: '2026-12-19' },
  { id: 'diya-design-151', designNumber: '151', title: 'Custom Aari Work Blouse', description: 'Classic South Indian muhurtham motifs hand-worked on pure silk.', collectionId: 'col-04', collectionName: 'Collection 04', availability: 'Available', minimumWorkingDays: 6, basePriceInr: 7250, usesCentralColorLibrary: true, accentHex: '#800020', imageDataUrl: designImg('custom-06.jpeg'), addedDate: '2026-12-19' },
  { id: 'diya-design-201', designNumber: '201', title: 'Custom Aari Work Blouse', description: 'Festive zardosi detailing balanced with structured neckline geometry.', collectionId: 'col-05', collectionName: 'Collection 05', availability: 'Available', minimumWorkingDays: 8, basePriceInr: 8500, usesCentralColorLibrary: true, accentHex: '#B08D57', imageDataUrl: designImg('custom-05.jpeg'), addedDate: '2026-12-20' },
  { id: 'diya-design-251', designNumber: '251', title: 'Custom Aari Work Blouse', description: 'Editorial back-cut design accented with kundan stones and pearls.', collectionId: 'col-06', collectionName: 'Collection 06', availability: 'Paused', minimumWorkingDays: 5, basePriceInr: 6950, usesCentralColorLibrary: true, accentHex: '#168B89', imageDataUrl: designImg('custom-08.jpeg'), addedDate: '2026-12-20' },
  { id: 'diya-design-301', designNumber: '301', title: 'Custom Aari Work Blouse', description: 'Artisanal sleeve work inspired by classical Vellore temple borders.', collectionId: 'col-07', collectionName: 'Collection 07', availability: 'Available', minimumWorkingDays: 7, basePriceInr: 7600, usesCentralColorLibrary: true, accentHex: '#D81B70', imageDataUrl: designImg('custom-07.jpeg'), addedDate: '2026-12-21' },
  { id: 'diya-design-351', designNumber: '351', title: 'Custom Aari Work Blouse', description: 'Contemporary reception piece retaining traditional metallic threadwork.', collectionId: 'col-08', collectionName: 'Collection 08', availability: 'Available', minimumWorkingDays: 6, basePriceInr: 7100, usesCentralColorLibrary: true, accentHex: '#174A36', imageDataUrl: designImg('custom-12.jpeg'), addedDate: '2026-12-21' },
  { id: 'diya-design-401', designNumber: '401', title: 'Custom Aari Work Blouse', description: 'Curated boutique edition tailored for deep jewel and pastel silks.', collectionId: 'col-09', collectionName: 'Collection 09', availability: 'Draft', minimumWorkingDays: 8, basePriceInr: 8200, usesCentralColorLibrary: true, accentHex: '#17264F', imageDataUrl: designImg('custom-09.jpeg'), addedDate: '2026-12-22' },
  { id: 'diya-design-451', designNumber: '451', title: 'Custom Aari Work Blouse', description: 'Collector-grade Aari couture crafted in limited daily batches.', collectionId: 'col-10', collectionName: 'Collection 10', availability: 'Available', minimumWorkingDays: 7, basePriceInr: 8800, usesCentralColorLibrary: true, accentHex: '#C49A27', imageDataUrl: designImg('custom-10.jpeg'), addedDate: '2026-12-22' },
];

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    orderRef: 'DB-DEMO-1042',
    customerRef: 'CUST-204',
    customerName: 'Ananya S. (Demo)',
    designNumber: '7356',
    selectedColorName: 'Wine',
    selectedColorHex: '#722F43',
    orderDate: '2026-12-22',
    originalExpectedCompletionDate: '2026-12-30',
    expectedCompletionDate: '2026-12-30',
    status: 'Pending',
    originalDesignPriceInr: 6850,
    additionalChargesInr: 0,
    amountInr: 6850,
    changeHistory: [],
  },
  {
    orderRef: 'DB-DEMO-1041',
    customerRef: 'CUST-198',
    customerName: 'Meera K. (Demo)',
    designNumber: '001',
    selectedColorName: 'Emerald Green',
    selectedColorHex: '#087A55',
    orderDate: '2026-12-21',
    originalExpectedCompletionDate: '2026-12-28',
    expectedCompletionDate: '2026-12-29',
    status: 'In Progress',
    originalDesignPriceInr: 7250,
    additionalChargesInr: 450,
    amountInr: 7700,
    changeHistory: [
      {
        id: 'chg-1',
        field: 'Due Date',
        previousValue: '2026-12-28',
        updatedValue: '2026-12-29',
        changedAt: '2026-12-22 10:15',
        reason: 'Extra sleeve bead detailing requested by customer.',
        actionDescription: 'Admin updated order due date',
      },
      {
        id: 'chg-2',
        field: 'Order Amount',
        previousValue: '₹7,250',
        updatedValue: '₹7,700',
        changedAt: '2026-12-22 10:16',
        reason: 'Added ₹450 for custom kundan sleeve border.',
        actionDescription: 'Admin added additional charge',
      },
    ],
  },
  {
    orderRef: 'DB-DEMO-1040',
    customerRef: 'CUST-195',
    customerName: 'Kavya R. (Demo)',
    designNumber: '051',
    selectedColorName: 'Bridal Red',
    selectedColorHex: '#C51E32',
    orderDate: '2026-12-20',
    originalExpectedCompletionDate: '2026-12-27',
    expectedCompletionDate: '2026-12-27',
    status: 'In Progress',
    originalDesignPriceInr: 7450,
    additionalChargesInr: 0,
    amountInr: 7450,
    changeHistory: [],
  },
  {
    orderRef: 'DB-DEMO-1039',
    customerRef: 'CUST-191',
    customerName: 'Divya P. (Demo)',
    designNumber: '101',
    selectedColorName: 'Royal Blue',
    selectedColorHex: '#2452A4',
    orderDate: '2026-12-19',
    originalExpectedCompletionDate: '2026-12-26',
    expectedCompletionDate: '2026-12-26',
    status: 'Pending',
    originalDesignPriceInr: 7900,
    additionalChargesInr: 0,
    amountInr: 7900,
    changeHistory: [],
  },
  {
    orderRef: 'DB-DEMO-1038',
    customerRef: 'CUST-184',
    customerName: 'Lakshmi N. (Demo)',
    designNumber: '151',
    selectedColorName: 'Maroon',
    selectedColorHex: '#800020',
    orderDate: '2026-12-16',
    originalExpectedCompletionDate: '2026-12-22',
    expectedCompletionDate: '2026-12-22',
    status: 'Completed',
    originalDesignPriceInr: 7250,
    additionalChargesInr: 0,
    amountInr: 7250,
    changeHistory: [],
  },
  {
    orderRef: 'DB-DEMO-1037',
    customerRef: 'CUST-179',
    customerName: 'Priya V. (Demo)',
    designNumber: '301',
    selectedColorName: 'Rani Pink',
    selectedColorHex: '#D81B70',
    orderDate: '2026-12-14',
    originalExpectedCompletionDate: '2026-12-21',
    expectedCompletionDate: '2026-12-21',
    status: 'Completed',
    originalDesignPriceInr: 7600,
    additionalChargesInr: 0,
    amountInr: 7600,
    changeHistory: [],
  },
];

export const DAILY_MAX_CAPACITY = 3;

export const INITIAL_PRODUCTION_SCHEDULE: ProductionDaySlot[] = [
  { dateIso: '2026-12-22', displayDate: 'Tue, 22 Dec', maxCapacity: DAILY_MAX_CAPACITY, usedSlots: 2, assignedOrders: ['DB-DEMO-1041', 'DB-DEMO-1040'] },
  { dateIso: '2026-12-23', displayDate: 'Wed, 23 Dec', maxCapacity: DAILY_MAX_CAPACITY, usedSlots: 3, assignedOrders: ['DB-DEMO-1041', 'DB-DEMO-1040', 'DB-DEMO-1042'] },
  { dateIso: '2026-12-24', displayDate: 'Thu, 24 Dec', maxCapacity: DAILY_MAX_CAPACITY, usedSlots: 2, assignedOrders: ['DB-DEMO-1042', 'DB-DEMO-1039'] },
  { dateIso: '2026-12-25', displayDate: 'Fri, 25 Dec', maxCapacity: DAILY_MAX_CAPACITY, usedSlots: 0, assignedOrders: [], isHoliday: true, holidayLabel: 'Boutique Holiday (Demo)' },
  { dateIso: '2026-12-26', displayDate: 'Sat, 26 Dec', maxCapacity: DAILY_MAX_CAPACITY, usedSlots: 1, assignedOrders: ['DB-DEMO-1039'] },
  { dateIso: '2026-12-28', displayDate: 'Mon, 28 Dec', maxCapacity: DAILY_MAX_CAPACITY, usedSlots: 0, assignedOrders: [] },
];

export const INITIAL_CUSTOMERS: CustomerRecord[] = [
  { customerRef: 'CUST-204', name: 'Ananya S. (Demo)', city: 'Vellore', totalOrders: 3, preferredShade: 'Wine', preferredShadeHex: '#722F43', lastOrderDate: '2026-12-22' },
  { customerRef: 'CUST-198', name: 'Meera K. (Demo)', city: 'Katpadi', totalOrders: 2, preferredShade: 'Emerald Green', preferredShadeHex: '#087A55', lastOrderDate: '2026-12-21' },
  { customerRef: 'CUST-195', name: 'Kavya R. (Demo)', city: 'Vellore', totalOrders: 1, preferredShade: 'Bridal Red', preferredShadeHex: '#C51E32', lastOrderDate: '2026-12-20' },
  { customerRef: 'CUST-191', name: 'Divya P. (Demo)', city: 'Chennai', totalOrders: 4, preferredShade: 'Royal Blue', preferredShadeHex: '#2452A4', lastOrderDate: '2026-12-19' },
  { customerRef: 'CUST-184', name: 'Lakshmi N. (Demo)', city: 'Ranipet', totalOrders: 2, preferredShade: 'Maroon', preferredShadeHex: '#800020', lastOrderDate: '2026-12-16' },
  { customerRef: 'CUST-179', name: 'Priya V. (Demo)', city: 'Vellore', totalOrders: 1, preferredShade: 'Rani Pink', preferredShadeHex: '#D81B70', lastOrderDate: '2026-12-14' },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  { id: 'n-1', title: 'Capacity Notice (Demo)', detail: 'Wed, 23 Dec has reached 3/3 booked blouse slots.', timeAgo: '15m ago', read: false },
  { id: 'n-2', title: 'New Demo Order Logged', detail: 'DB-DEMO-1042 for Design 7356 (Wine) is pending review.', timeAgo: '1h ago', read: false },
  { id: 'n-3', title: 'Collection 09 Draft', detail: 'Design 401 is currently marked as Draft in inventory.', timeAgo: '3h ago', read: true },
];
