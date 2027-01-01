import type { ColorSwatch } from '../types/boutique';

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
