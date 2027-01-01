import type { ColorSwatch, DemoOrder, OrderStatus } from '../types/boutique';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '/api';

interface BackendColorRow {
  id: string;
  name: string;
  hex_code: string;
  family: string;
  is_active: boolean;
}

function inferSilkTone(hex: string, family: string): ColorSwatch['silkTone'] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  if (lum > 0.72) return 'pastel';
  if (lum < 0.18) return 'dark';
  if (family === 'Gold and Beige' || family === 'Yellow and Mustard') return 'gold';
  if (family === 'Maroon and Wine' || lum < 0.3) return 'deep';
  return 'rich';
}

export interface BackendDesignRow {
  id: string;
  design_number: string;
  name: string;
  description: string;
  collection_id: string;
  main_image_url: string;
  fabric_mask_url: string | null;
  embroidery_mask_url: string | null;
  minimum_work_duration: number;
  price_inr: number;
  availability_status: 'available' | 'paused' | 'draft' | 'archived';
}

export interface BackendCollectionRow {
  id: string;
  collection_code: string;
  name: string;
}

export async function fetchLiveCollections(): Promise<BackendCollectionRow[]> {
  try {
    const res = await fetch(`${API_BASE}/collections?limit=50`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      success?: boolean;
      data?: { items?: BackendCollectionRow[] };
    };
    return json.success && Array.isArray(json.data?.items) ? json.data.items : [];
  } catch {
    return [];
  }
}

export async function fetchLiveDesigns(): Promise<BackendDesignRow[]> {
  try {
    const res = await fetch(`${API_BASE}/designs?limit=100`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      success?: boolean;
      data?: { items?: BackendDesignRow[] };
    };
    return json.success && Array.isArray(json.data?.items) ? json.data.items : [];
  } catch {
    return [];
  }
}

export interface BackendOrderResponse {
  order: {
    id: string;
    order_reference: string;
    status: string;
    final_amount_inr: number;
    current_expected_completion_date: string;
    created_at: string;
  };
  customer: {
    id: string;
    full_name: string;
    phone: string;
  };
}

export async function submitOrderToBackend(payload: {
  customer: { full_name: string; phone: string; email?: string };
  items: Array<{ design_id: string; color_id: string; quantity: number }>;
  notes: string;
  idempotency_key: string;
}): Promise<BackendOrderResponse | null> {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  const json = (await res.json()) as {
    success?: boolean;
    data?: BackendOrderResponse;
    error?: { message?: string };
  };
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error?.message || 'Unable to submit order to backend.');
  }
  return json.data;
}

export async function fetchMasterColorPalette(): Promise<{
  connected: boolean;
  shades: ColorSwatch[];
}> {
  try {
    const res = await fetch(`${API_BASE}/colors/palette`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return { connected: false, shades: [] };
    const json = (await res.json()) as {
      success?: boolean;
      data?: { shades?: BackendColorRow[] };
    };
    const rows = json.data?.shades ?? [];
    if (!json.success || rows.length === 0) return { connected: false, shades: [] };

    return {
      connected: true,
      shades: rows.map((row) => ({
        id: row.id,
        name: row.name,
        hex: row.hex_code,
        family: row.family,
        silkTone: inferSilkTone(row.hex_code, row.family),
      })),
    };
  } catch {
    return { connected: false, shades: [] };
  }
}

const DB_STATUS_TO_ARTISAN: Record<string, OrderStatus> = {
  pending: 'Pending',
  confirmed: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Pending',
};

export async function fetchLiveProductionQueue(): Promise<{
  connected: boolean;
  bookedSlotsByDate: Record<string, number>;
}> {
  try {
    const res = await fetch(`${API_BASE}/orders/production-queue`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return { connected: false, bookedSlotsByDate: {} };
    const json = (await res.json()) as {
      success?: boolean;
      data?: { bookedSlotsByDate?: Record<string, number> };
    };
    if (!json.success || !json.data?.bookedSlotsByDate) {
      return { connected: false, bookedSlotsByDate: {} };
    }
    return {
      connected: true,
      bookedSlotsByDate: json.data.bookedSlotsByDate,
    };
  } catch {
    return { connected: false, bookedSlotsByDate: {} };
  }
}

export async function fetchArtisanOrderByRef(orderRef: string): Promise<DemoOrder | null> {
  try {
    const res = await fetch(`${API_BASE}/orders/artisan/${encodeURIComponent(orderRef)}`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        order?: {
          order_reference: string;
          status: string;
          current_expected_completion_date: string;
          notes: string;
          created_at: string;
          order_items?: Array<{
            design_id: string | null;
            design_number: string;
            design_name: string;
            selected_color_name: string;
            selected_color_hex: string;
            quantity: number;
            unit_price_inr: number;
          }>;
        };
      };
    };
    const o = json.data?.order;
    if (!json.success || !o) return null;

    const items = (o.order_items ?? []).map((it, idx) => ({
      id: `${o.order_reference}-${idx}`,
      productId: it.design_id || `diya-design-${it.design_number}`,
      designNumber: it.design_number,
      productName: it.design_name,
      selectedColor: {
        id: it.selected_color_name.toLowerCase().replace(/\s+/g, '-'),
        name: it.selected_color_name,
        hex: it.selected_color_hex,
        silkTone: inferSilkTone(it.selected_color_hex, ''),
      },
      size: 'Boutique Fit',
      measurementMode: 'Standard Boutique Size' as const,
      estimatedCompletionDate: o.current_expected_completion_date,
      estimatedDeliveryDate: o.current_expected_completion_date,
      priceInr: Number(it.unit_price_inr),
      quantity: it.quantity,
    }));

    return {
      orderRef: o.order_reference,
      customerRef: 'ARTISAN-QR',
      createdAtIso: o.created_at,
      items,
      customer: { name: 'Boutique Order', phone: '' },
      additionalRequirements: o.notes || '',
      stylePresets: [],
      subtotalInr: items.reduce((s, it) => s + it.priceInr * it.quantity, 0),
      paymentStatus: 'Pending (Demo — Pay at Boutique)',
      estimatedCompletionDate: o.current_expected_completion_date,
      estimatedDeliveryDate: o.current_expected_completion_date,
      status: DB_STATUS_TO_ARTISAN[o.status] ?? 'Pending',
      qrPayload:
        typeof window !== 'undefined'
          ? `${window.location.origin}/?artisanOrder=${encodeURIComponent(o.order_reference)}`
          : o.order_reference,
    };
  } catch {
    return null;
  }
}
