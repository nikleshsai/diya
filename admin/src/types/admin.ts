export type AdminSectionId =
  | 'dashboard'
  | 'inventory'
  | 'colors'
  | 'collections'
  | 'orders'
  | 'production'
  | 'customers'
  | 'billing'
  | 'settings';

export type DesignAvailability = 'Available' | 'Paused' | 'Draft';
export type OrderProductionStatus = 'Pending' | 'In Progress' | 'Completed';

export type ColorFamily =
  | 'Red'
  | 'Pink'
  | 'Maroon and Wine'
  | 'Orange and Peach'
  | 'Yellow and Mustard'
  | 'Gold and Beige'
  | 'Green'
  | 'Teal and Turquoise'
  | 'Blue'
  | 'Purple'
  | 'Brown'
  | 'Grey and Silver'
  | 'White and Ivory'
  | 'Black and Neutrals';

export interface MasterColorShade {
  id: string;
  name: string;
  hex_code: string;
  family: ColorFamily;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Customer-facing centralized colour contract (future backend sync target).
 * Every Aari design shares this single active colour library.
 */
export interface CustomerColorPaletteContract {
  totalActiveShades: number;
  families: Array<{
    family: ColorFamily;
    shades: Array<{
      id: string;
      name: string;
      hex_code: string;
    }>;
  }>;
}

export interface AariDesignRecord {
  id: string;
  designNumber: string;
  title: string;
  description: string;
  collectionId: string;
  collectionName: string;
  availability: DesignAvailability;
  minimumWorkingDays: number;
  basePriceInr: number;
  /** All designs share the single centralized Master Colour Library */
  usesCentralColorLibrary: true;
  accentHex: string;
  imageDataUrl?: string;
  addedDate: string;
}

export interface CollectionRecord {
  id: string;
  number: string;
  name: string;
  rangeLabel: string;
  activeDesigns: number;
  placeholderSlots: number;
  totalCapacity: number;
  description: string;
  status?: 'active' | 'inactive' | 'archived';
  displayOrder?: number;
}

export interface OrderChangeEntry {
  id: string;
  field: 'Due Date' | 'Order Amount' | 'Status';
  previousValue: string;
  updatedValue: string;
  changedAt: string;
  reason: string;
  actionDescription: string;
}

export interface OrderRecord {
  orderRef: string;
  customerRef: string;
  customerName: string;
  designNumber: string;
  selectedColorName: string;
  selectedColorHex: string;
  orderDate: string;
  originalExpectedCompletionDate: string;
  expectedCompletionDate: string;
  status: OrderProductionStatus;
  originalDesignPriceInr: number;
  additionalChargesInr: number;
  amountInr: number;
  changeHistory: OrderChangeEntry[];
}

export interface ProductionDaySlot {
  dateIso: string;
  displayDate: string;
  maxCapacity: number;
  usedSlots: number;
  assignedOrders: string[];
  isHoliday?: boolean;
  holidayLabel?: string;
}

export interface CustomerRecord {
  customerRef: string;
  name: string;
  city: string;
  totalOrders: number;
  preferredShade: string;
  preferredShadeHex: string;
  lastOrderDate: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
}
