import type {
  AariDesignRecord,
  CollectionRecord,
  CustomerRecord,
  MasterColorShade,
  OrderProductionStatus,
  OrderRecord,
  ProductionDaySlot,
} from '../types/admin';

const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
const API_BASE = viteEnv?.VITE_API_BASE_URL?.replace(/\/+$/, '') || '/api';

export interface AdminSessionUser {
  id: string;
  email: string;
  fullName: string;
  roleName: string;
  permissions: string[];
}

const AVAILABILITY_TO_DB: Record<AariDesignRecord['availability'], string> = {
  Available: 'available',
  Paused: 'paused',
  Draft: 'draft',
};

const DB_TO_AVAILABILITY: Record<string, AariDesignRecord['availability']> = {
  available: 'Available',
  paused: 'Paused',
  draft: 'Draft',
  archived: 'Draft',
};

const ORDER_STATUS_TO_DB: Record<OrderProductionStatus, string> = {
  Pending: 'pending',
  'In Progress': 'in_progress',
  Completed: 'completed',
};

const DB_TO_ORDER_STATUS: Record<string, OrderProductionStatus> = {
  pending: 'Pending',
  confirmed: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Pending',
};

export async function loginAdminBackend(
  email: string,
  password: string
): Promise<{ accessToken: string; admin: AdminSessionUser }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = (await res.json()) as {
    success?: boolean;
    data?: { accessToken: string; admin: AdminSessionUser };
    error?: { message?: string };
  };
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error?.message || 'Unable to sign in.');
  }
  return json.data;
}

export async function fetchCurrentAdminSession(
  token: string
): Promise<AdminSessionUser | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: { admin?: AdminSessionUser };
    };
    return json.data?.admin ?? null;
  } catch {
    return null;
  }
}

export async function logoutAdminBackend(token: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    /* ignore network error on logout */
  }
}

export async function fetchLiveMasterColors(): Promise<MasterColorShade[] | null> {
  try {
    const res = await fetch(`${API_BASE}/colors?includeInactive=true&limit=200`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: { items?: MasterColorShade[] };
    };
    const items = json.data?.items;
    if (!json.success || !Array.isArray(items) || items.length === 0) return null;
    return items;
  } catch {
    return null;
  }
}

export async function syncShadeToBackend(
  action: 'create' | 'update' | 'activate' | 'deactivate' | 'delete',
  shade: MasterColorShade,
  token: string | null
): Promise<void> {
  if (!token) return;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  if (action === 'create') {
    await fetch(`${API_BASE}/colors`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: shade.name,
        hex_code: shade.hex_code,
        family: shade.family,
        is_active: shade.is_active,
      }),
    });
  } else if (action === 'update') {
    await fetch(`${API_BASE}/colors/${shade.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        name: shade.name,
        hex_code: shade.hex_code,
        family: shade.family,
        is_active: shade.is_active,
      }),
    });
  } else if (action === 'activate' || action === 'deactivate') {
    await fetch(`${API_BASE}/colors/${shade.id}/${action}`, {
      method: 'PATCH',
      headers,
    });
  } else if (action === 'delete') {
    await fetch(`${API_BASE}/colors/${shade.id}`, {
      method: 'DELETE',
      headers,
    });
  }
}

export async function checkTallyStatus(token?: string | null): Promise<{
  reachable: boolean;
  message: string;
}> {
  try {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}/billing/tally/status`, {
      headers,
      signal: AbortSignal.timeout(3500),
    });
    if (res.status === 401) {
      return {
        reachable: false,
        message:
          'Backend TallyPrime API is active (/api/billing/tally/status) and protected by Admin Auth. Download XML directly or sign in to push to local TallyPrime (port 9000).',
      };
    }
    const json = (await res.json()) as {
      data?: { reachable?: boolean; message?: string };
    };
    return {
      reachable: Boolean(json.data?.reachable),
      message: json.data?.message || 'Checked TallyPrime status.',
    };
  } catch {
    return {
      reachable: false,
      message:
        'Backend server is offline. You can still preview and download TallyPrime Sales Voucher XML files locally.',
    };
  }
}

export async function syncOrderToTallyBackend(
  orderIdOrRef: string,
  token?: string | null
): Promise<{
  synced: boolean;
  message: string;
}> {
  try {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}/billing/tally/sync/${orderIdOrRef}`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 401) {
      return {
        synced: false,
        message:
          'Live push requires an authenticated Admin session. Use "Download" to import the XML directly into TallyPrime.',
      };
    }
    const json = (await res.json()) as { success?: boolean; message?: string; error?: { message?: string } };
    return {
      synced: Boolean(json.success),
      message: json.message || json.error?.message || 'TallyPrime sync response received.',
    };
  } catch {
    return {
      synced: false,
      message: 'Backend unreachable — use "Download" to import the Sales Voucher XML into TallyPrime.',
    };
  }
}

export async function fetchAdminCollections(): Promise<CollectionRecord[] | null> {
  try {
    const res = await fetch(`${API_BASE}/collections?includeInactive=true&limit=50`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        items?: Array<{
          id: string;
          collection_code: string;
          name: string;
          range_label: string | null;
          description: string;
          status: 'active' | 'inactive' | 'archived';
          display_order: number;
        }>;
      };
    };
    const items = json.data?.items;
    if (!json.success || !Array.isArray(items) || items.length === 0) return null;
    return items.map((c) => ({
      id: c.id,
      number: c.collection_code.replace(/^COL-/i, ''),
      name: c.name,
      rangeLabel: c.range_label || '',
      activeDesigns: 0,
      placeholderSlots: 5,
      totalCapacity: 50,
      description: c.description,
      status: c.status,
      displayOrder: c.display_order,
    }));
  } catch {
    return null;
  }
}

export async function fetchAdminDesigns(
  fallbackImagesByNum: Map<string, string | undefined>,
  collectionNameById?: Map<string, string>
): Promise<AariDesignRecord[] | null> {
  try {
    const res = await fetch(`${API_BASE}/designs?includeUnavailable=true&limit=100`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        items?: Array<{
          id: string;
          design_number: string;
          name: string;
          description: string;
          collection_id: string;
          main_image_url: string;
          minimum_work_duration: number;
          price_inr: number;
          availability_status: string;
          created_at: string;
        }>;
      };
    };
    const items = json.data?.items;
    if (!json.success || !Array.isArray(items) || items.length === 0) return null;
    return items.map((d) => ({
      id: d.id,
      designNumber: d.design_number,
      title: d.name,
      description: d.description,
      collectionId: d.collection_id,
      collectionName: collectionNameById?.get(d.collection_id) || 'Collection 01',
      availability: DB_TO_AVAILABILITY[d.availability_status] ?? 'Available',
      minimumWorkingDays: d.minimum_work_duration,
      basePriceInr: Number(d.price_inr),
      usesCentralColorLibrary: true,
      accentHex: '#722F43',
      imageDataUrl:
        fallbackImagesByNum.get(d.design_number) ||
        (d.main_image_url.startsWith('http') ? d.main_image_url : undefined),
      addedDate: d.created_at.slice(0, 10),
    }));
  } catch {
    return null;
  }
}

export async function fetchAdminOrders(token: string): Promise<OrderRecord[] | null> {
  try {
    const res = await fetch(`${API_BASE}/orders?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        items?: Array<{
          id: string;
          order_reference: string;
          status: string;
          original_amount_inr: number;
          adjustment_inr: number;
          final_amount_inr: number;
          original_expected_completion_date: string;
          current_expected_completion_date: string;
          created_at: string;
          customers?: { id: string; full_name: string } | null;
          order_items?: Array<{
            design_number: string;
            selected_color_name: string;
            selected_color_hex: string;
          }>;
        }>;
      };
    };
    const items = json.data?.items;
    if (!json.success || !Array.isArray(items)) return null;
    return items.map((o) => {
      const first = o.order_items?.[0];
      return {
        orderRef: o.order_reference,
        backendId: o.id,
        customerRef: o.customers?.id.slice(0, 8).toUpperCase() || 'CUST',
        customerName: o.customers?.full_name || 'Boutique Customer',
        designNumber: first?.design_number || '7356',
        selectedColorName: first?.selected_color_name || 'Wine',
        selectedColorHex: first?.selected_color_hex || '#722F43',
        orderDate: o.created_at.slice(0, 10),
        originalExpectedCompletionDate: o.original_expected_completion_date,
        expectedCompletionDate: o.current_expected_completion_date,
        status: DB_TO_ORDER_STATUS[o.status] ?? 'Pending',
        originalDesignPriceInr: Number(o.original_amount_inr),
        additionalChargesInr: Number(o.adjustment_inr),
        amountInr: Number(o.final_amount_inr),
        changeHistory: [],
      } as OrderRecord & { backendId?: string };
    });
  } catch {
    return null;
  }
}

export async function syncDesignToBackend(
  record: AariDesignRecord,
  isNew: boolean,
  token: string | null
): Promise<void> {
  if (!token) return;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  const body = {
    design_number: record.designNumber,
    name: record.title,
    description: record.description,
    collection_id: record.collectionId,
    main_image_url: record.imageDataUrl || '/assets/design-7356-master.webp',
    minimum_work_duration: record.minimumWorkingDays,
    price_inr: record.basePriceInr,
    availability_status: AVAILABILITY_TO_DB[record.availability] ?? 'available',
  };
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (isNew || !uuidRegex.test(record.id)) {
    await fetch(`${API_BASE}/designs`, { method: 'POST', headers, body: JSON.stringify(body) });
  } else {
    await fetch(`${API_BASE}/designs/${record.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    });
  }
}

export async function syncOrderUpdateToBackend(
  backendOrderId: string | undefined,
  action: 'status' | 'due-date' | 'adjustment',
  payload: Record<string, unknown>,
  token: string | null
): Promise<void> {
  if (!token || !backendOrderId) return;
  const mappedPayload =
    action === 'status' && typeof payload.status === 'string'
      ? {
          status:
            ORDER_STATUS_TO_DB[payload.status as OrderProductionStatus] ?? 'pending',
          change_reason: payload.change_reason,
        }
      : payload;

  await fetch(`${API_BASE}/orders/${backendOrderId}/${action}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(mappedPayload),
  });
}

export async function fetchAdminCustomers(
  token: string,
  orders: OrderRecord[]
): Promise<CustomerRecord[] | null> {
  try {
    const res = await fetch(`${API_BASE}/customers?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        items?: Array<{
          id: string;
          full_name: string;
          phone: string;
          address: string | null;
          created_at: string;
        }>;
      };
    };
    const items = json.data?.items;
    if (!json.success || !Array.isArray(items)) return null;

    return items.map((c) => {
      const ref = c.id.slice(0, 8).toUpperCase();
      const custOrders = orders.filter((o) => o.customerRef === ref);
      const latest = custOrders[0];
      return {
        customerRef: ref,
        name: c.full_name,
        city: c.address || c.phone,
        totalOrders: custOrders.length || 1,
        preferredShade: latest?.selectedColorName || 'Wine',
        preferredShadeHex: latest?.selectedColorHex || '#722F43',
        lastOrderDate: latest?.orderDate || c.created_at.slice(0, 10),
      };
    });
  } catch {
    return null;
  }
}

export async function fetchAdminProductionQueue(): Promise<{
  dailyCapacity: number;
  bookedSlotsByDate: Record<string, number>;
} | null> {
  try {
    const res = await fetch(`${API_BASE}/orders/production-queue`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: { dailyCapacity?: number; bookedSlotsByDate?: Record<string, number> };
    };
    if (!json.success || !json.data?.bookedSlotsByDate) return null;
    return {
      dailyCapacity: json.data.dailyCapacity ?? 3,
      bookedSlotsByDate: json.data.bookedSlotsByDate,
    };
  } catch {
    return null;
  }
}

export function buildLiveProductionSchedule(
  orders: OrderRecord[],
  bookedSlotsByDate: Record<string, number>,
  dailyCapacity = 3
): ProductionDaySlot[] {
  const slots: ProductionDaySlot[] = [];
  const base = new Date();

  for (let offset = 0; offset < 6; offset++) {
    const d = new Date(Date.UTC(base.getFullYear(), base.getMonth(), base.getDate() + offset));
    const dateIso = d.toISOString().slice(0, 10);
    const isSunday = d.getUTCDay() === 0;
    const formatted = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    const displayDate = offset === 0 ? `Today · ${formatted}` : formatted;

    const assignedForDay = orders
      .filter((o) => o.orderDate === dateIso || o.expectedCompletionDate === dateIso)
      .map((o) => o.orderRef);

    const usedSlots = isSunday
      ? 0
      : Math.max(bookedSlotsByDate[dateIso] ?? 0, offset === 0 ? Math.min(dailyCapacity, assignedForDay.length) : 0);

    slots.push({
      dateIso,
      displayDate,
      maxCapacity: isSunday ? 0 : dailyCapacity,
      usedSlots,
      assignedOrders: assignedForDay,
      isHoliday: isSunday,
      holidayLabel: isSunday ? 'Weekly Boutique Off (Sunday)' : undefined,
    });
  }

  return slots;
}

export async function saveCollectionToBackend(
  col: CollectionRecord,
  isNew: boolean,
  token: string | null
): Promise<CollectionRecord | null> {
  if (!token) return null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  const body = {
    collection_code: `COL-${col.number}`.toUpperCase(),
    name: col.name,
    range_label: col.rangeLabel || undefined,
    description: col.description,
    display_order: col.displayOrder ?? (Number(col.number) || 0),
    status: col.status ?? 'active',
  };
  const url = isNew ? `${API_BASE}/collections` : `${API_BASE}/collections/${col.id}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PATCH',
    headers,
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as {
    success?: boolean;
    data?: {
      collection?: {
        id: string;
        collection_code: string;
        name: string;
        range_label: string | null;
        description: string;
        status: 'active' | 'inactive' | 'archived';
        display_order: number;
      };
    };
    error?: { message?: string };
  };
  if (!res.ok || !json.success || !json.data?.collection) {
    throw new Error(json.error?.message || 'Failed to save collection.');
  }
  const c = json.data.collection;
  return {
    id: c.id,
    number: c.collection_code.replace(/^COL-/i, ''),
    name: c.name,
    rangeLabel: c.range_label || '',
    activeDesigns: col.activeDesigns,
    placeholderSlots: col.placeholderSlots,
    totalCapacity: col.totalCapacity,
    description: c.description,
    status: c.status,
    displayOrder: c.display_order,
  };
}

export async function deleteCollectionFromBackend(
  id: string,
  archiveOnly: boolean,
  token: string | null
): Promise<void> {
  if (!token) return;
  const res = await fetch(
    `${API_BASE}/collections/${id}${archiveOnly ? '?archive=true' : ''}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const json = (await res.json()) as { success?: boolean; error?: { message?: string } };
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || 'Failed to delete collection.');
  }
}

export async function deleteDesignFromBackend(
  id: string,
  token: string | null
): Promise<void> {
  if (!token) return;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) return;
  await fetch(`${API_BASE}/designs/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}
