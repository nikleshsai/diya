export type BoutiquePage = 'home' | 'product' | 'custom-aari' | 'artisan';

export type OrderStatus = 'Pending' | 'In Progress' | 'Completed';

export interface CustomerDetails {
  name: string;
  phone: string;
  email?: string;
}

export interface DemoOrder {
  orderRef: string;
  customerRef: string;
  createdAtIso: string;
  items: CartItem[];
  customer: CustomerDetails;
  additionalRequirements: string;
  stylePresets: string[];
  subtotalInr: number;
  paymentStatus: 'Pending (Demo — Pay at Boutique)';
  estimatedCompletionDate: string;
  estimatedDeliveryDate: string;
  status: OrderStatus;
  /** Safe mock QR payload containing only the demo reference URL (no personal info) */
  qrPayload: string;
}

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
  family?: string;
  /** Optional tone hint for realistic silk highlight/shadow calibration */
  silkTone?: 'deep' | 'rich' | 'pastel' | 'gold' | 'dark';
}

export interface ProductImageAsset {
  id: string;
  /** Primary display URL (cropped, banner-free editorial master) */
  url: string;
  /** Optional future Cloudinary public ID */
  cloudinaryPublicId?: string;
  /** Precomputed or segmented fabric mask URL (or 'auto' for runtime segmentation) */
  fabricMaskUrl: string;
  /** Precomputed embroidery/gold-work protection mask URL (or 'auto' for runtime segmentation) */
  embroideryMaskUrl: string;
  /** Enables automatic top white-banner cropping and adaptive fabric segmentation */
  autoSegment?: boolean;
  alt: string;
  /** Crop coordinates applied to raw upload if uncropped */
  cropTopRatio?: number;
}

export interface ProductConfig {
  productId: string;
  designNumber: string;
  name: string;
  subtitle: string;
  category: string;
  collectionNumber?: string;
  description: string;
  craftDetails: string[];
  fabricType: string;
  embroideryType: string;
  basePriceInr: number;
  active: boolean;
  images: ProductImageAsset[];
  availableColors: ColorSwatch[];
  defaultColorId: string;
  /** Admin-configurable minimum working days specific to this design */
  minimumWorkingDays: number;
  /** Boutique-wide or design-specific daily production capacity (max 3/day) */
  dailyProductionCapacity: number;
  /** JS getDay() indices: 0=Sun, 1=Mon, ..., 6=Sat */
  workingDays: number[];
  /** ISO YYYY-MM-DD holiday dates */
  holidayDates: string[];
  /** Separate transit/shipping duration in calendar/business days */
  estimatedShippingDays: number;
}

export interface ProductionDayBooking {
  date: string; // YYYY-MM-DD
  bookedSlots: number;
  orderRefs: string[];
}

export interface ProductionEstimate {
  isDemoData: true;
  referenceDate: string;
  designNumber: string;
  minimumWorkingDays: number;
  dailyProductionCapacity: number;
  queueStartDate: string;
  assignedSlotNumber: number;
  slotsOccupiedOnStartDay: number;
  daysDelayedDueToQueue: number;
  estimatedCompletionDate: string;
  estimatedShippingDays: number;
  estimatedDeliveryDate: string;
  skippedHolidays: string[];
  notes: string;
}

export interface CartItem {
  id: string;
  productId: string;
  designNumber: string;
  productName: string;
  selectedColor: ColorSwatch;
  size: string;
  measurementMode: 'Standard Boutique Size' | 'Custom Measurements (At Checkout / Boutique Call)';
  estimatedCompletionDate: string;
  estimatedDeliveryDate: string;
  priceInr: number;
  quantity: number;
  previewDataUrl?: string;
}
