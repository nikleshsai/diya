import crypto from 'node:crypto';
import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import * as colorRepo from '../repositories/color.repository';
import * as designRepo from '../repositories/design.repository';
import * as orderRepo from '../repositories/order.repository';
import * as customerService from './customer.service';
import { calculateExpectedCompletion } from './production.service';
import type { CreateOrderInput, ListOrdersQuery } from '../validators/order.validator';

function generateOrderReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `DB-${datePart}-${rand}`;
}

function generateInvoiceNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `INV-${datePart}-${rand}`;
}

export const ALLOWED_ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'in_progress', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function isValidOrderStatusTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return true;
  return (ALLOWED_ORDER_STATUS_TRANSITIONS[fromStatus] ?? []).includes(toStatus);
}

export async function createCustomerOrder(input: CreateOrderInput) {
  const supabase = getSupabaseAdminClient();

  if (input.idempotency_key) {
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('idempotency_key', input.idempotency_key)
      .maybeSingle();
    if (existingOrder) {
      throw new AppError(
        `Duplicate order submission detected (${existingOrder.order_reference}).`,
        409,
        'DUPLICATE_ORDER_SUBMISSION'
      );
    }
  }

  // 1. Validate all designs & active master colours on the backend
  const resolvedItems: Array<{
    design_id: string;
    design_number: string;
    design_name: string;
    color_id: string;
    selected_color_name: string;
    selected_color_hex: string;
    unit_price_inr: number;
    quantity: number;
    work_duration_days: number;
    item_subtotal_inr: number;
  }> = [];

  let originalAmountInr = 0;
  let maxWorkDuration = 1;
  let totalPieces = 0;

  for (const item of input.items) {
    const design = await designRepo.findDesignById(item.design_id);
    if (!design || design.availability_status !== 'available') {
      throw new AppError(
        `Design ${item.design_id} is unavailable or does not exist.`,
        400,
        'DESIGN_UNAVAILABLE'
      );
    }

    const color = await colorRepo.findColorById(item.color_id);
    if (!color || !color.is_active) {
      throw new AppError(
        `Selected colour ${item.color_id} is inactive or does not exist.`,
        400,
        'COLOR_UNAVAILABLE'
      );
    }

    const unitPrice = Number(design.price_inr);
    const subtotal = Number((unitPrice * item.quantity).toFixed(2));
    originalAmountInr += subtotal;
    totalPieces += item.quantity;
    if (design.minimum_work_duration > maxWorkDuration) {
      maxWorkDuration = design.minimum_work_duration;
    }

    resolvedItems.push({
      design_id: design.id,
      design_number: design.design_number,
      design_name: design.name,
      color_id: color.id,
      selected_color_name: color.name,
      selected_color_hex: color.hex_code,
      unit_price_inr: unitPrice,
      quantity: item.quantity,
      work_duration_days: design.minimum_work_duration,
      item_subtotal_inr: subtotal,
    });
  }

  originalAmountInr = Number(originalAmountInr.toFixed(2));

  // 2. Calculate production queue & completion date on backend (max 3 pieces/day)
  const todayIso = new Date().toISOString().slice(0, 10);
  const counts = await orderRepo.getScheduledCountsFromDate(todayIso);
  const { scheduledStartDate, expectedCompletionDate } = calculateExpectedCompletion(
    maxWorkDuration,
    counts,
    todayIso,
    totalPieces
  );

  // 3. Identify or create customer record
  const customer = await customerService.identifyOrCreateCustomer(input.customer);
  const orderRef = generateOrderReference();

  // 4. Insert order
  const { data: createdOrder, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_reference: orderRef,
      customer_id: customer.id,
      status: 'pending',
      original_amount_inr: originalAmountInr,
      adjustment_inr: 0,
      final_amount_inr: originalAmountInr,
      original_expected_completion_date: expectedCompletionDate,
      current_expected_completion_date: expectedCompletionDate,
      notes: input.notes,
      ...(input.idempotency_key ? { idempotency_key: input.idempotency_key } : {}),
    })
    .select('*')
    .single();

  if (orderError || !createdOrder) {
    throw new AppError(orderError?.message || 'Failed to create order.', 500, 'ORDER_CREATE_FAILED');
  }

  // 5. Insert snapshot order_items
  const orderItemRows = resolvedItems.map((it) => ({
    order_id: createdOrder.id,
    ...it,
  }));
  const { data: createdItems, error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItemRows)
    .select('*');

  if (itemsError) {
    await supabase.from('orders').delete().eq('id', createdOrder.id);
    throw new AppError(itemsError.message, 500, 'ORDER_ITEMS_CREATE_FAILED');
  }

  // 6. Insert production schedule + initial status history
  const { data: scheduleRow, error: scheduleError } = await supabase
    .from('production_schedules')
    .insert({
      order_id: createdOrder.id,
      scheduled_date: scheduledStartDate,
      work_duration_days: maxWorkDuration,
      production_status: 'queued',
    })
    .select('*')
    .single();

  if (scheduleError || !scheduleRow) {
    await supabase.from('orders').delete().eq('id', createdOrder.id);
    throw new AppError(
      scheduleError?.message || 'Failed to schedule production.',
      500,
      'PRODUCTION_SCHEDULE_FAILED'
    );
  }

  await supabase.from('production_status_history').insert({
    production_schedule_id: scheduleRow.id,
    previous_status: null,
    new_status: 'queued',
    notes: 'Order queued automatically upon creation.',
  });

  // 7. Create connected invoice + invoice items
  const { data: invoiceRow, error: invoiceError } = await supabase
    .from('invoices')
    .insert({
      invoice_number: generateInvoiceNumber(),
      order_id: createdOrder.id,
      subtotal_inr: originalAmountInr,
      adjustment_inr: 0,
      total_amount_inr: originalAmountInr,
      payment_status: 'unpaid',
    })
    .select('*')
    .single();

  if (invoiceError) {
    await supabase.from('orders').delete().eq('id', createdOrder.id);
    throw new AppError(invoiceError.message, 500, 'INVOICE_CREATE_FAILED');
  }

  if (invoiceRow) {
    await supabase.from('invoice_items').insert(
      resolvedItems.map((it) => ({
        invoice_id: invoiceRow.id,
        description: `Design ${it.design_number} — ${it.design_name} (${it.selected_color_name})`,
        quantity: it.quantity,
        unit_price_inr: it.unit_price_inr,
        line_total_inr: it.item_subtotal_inr,
      }))
    );
  }

  return {
    order: createdOrder,
    items: createdItems ?? [],
    customer: {
      id: customer.id,
      full_name: customer.full_name,
      phone: customer.phone,
    },
    production: scheduleRow,
    invoice: invoiceRow,
  };
}

export async function listOrders(query: ListOrdersQuery) {
  return orderRepo.findAllOrders(query);
}

export async function getOrderById(id: string) {
  const order = await orderRepo.findOrderById(id);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  return order;
}

export async function getPublicProductionQueue() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const counts = await orderRepo.getScheduledCountsFromDate(todayIso);
  const bookedSlotsByDate: Record<string, number> = {};
  for (const [date, count] of counts.entries()) {
    bookedSlotsByDate[date] = count;
  }
  return {
    dailyCapacity: 3,
    bookedSlotsByDate,
  };
}

export async function getPublicArtisanOrderByRef(orderRef: string) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('orders')
    .select(
      'order_reference, status, current_expected_completion_date, notes, created_at, order_items(design_id, design_number, design_name, selected_color_name, selected_color_hex, quantity, unit_price_inr)'
    )
    .eq('order_reference', orderRef)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500, 'ORDER_QUERY_FAILED');
  if (!data) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  return data;
}

export async function updateOrderStatus(
  id: string,
  status: string,
  reason?: string,
  adminId?: string
) {
  const supabase = getSupabaseAdminClient();
  const existing = await getOrderById(id);

  if (!isValidOrderStatusTransition(existing.status, status)) {
    throw new AppError(
      `Invalid order status transition from '${existing.status}' to '${status}'.`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const { data: updated, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'ORDER_UPDATE_FAILED');

  await supabase.from('order_change_history').insert({
    order_id: id,
    field_name: 'status',
    previous_value: existing.status,
    new_value: status,
    change_reason: reason || 'Status updated by admin.',
    changed_by: adminId,
  });

  return updated;
}

export async function updateProductionStatus(
  orderId: string,
  productionStatus: 'queued' | 'in_progress' | 'completed' | 'on_hold',
  notes?: string,
  adminId?: string
) {
  const supabase = getSupabaseAdminClient();
  await getOrderById(orderId);

  const { data: schedule, error: fetchError } = await supabase
    .from('production_schedules')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();

  if (fetchError || !schedule) {
    throw new AppError('Production schedule not found for order.', 404, 'SCHEDULE_NOT_FOUND');
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const patch: Record<string, unknown> = { production_status: productionStatus };
  if (productionStatus === 'in_progress' && !schedule.start_date) {
    patch.start_date = todayIso;
  }
  if (productionStatus === 'completed') {
    patch.completion_date = todayIso;
  }

  const { data: updated, error } = await supabase
    .from('production_schedules')
    .update(patch)
    .eq('id', schedule.id)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'PRODUCTION_UPDATE_FAILED');

  await supabase.from('production_status_history').insert({
    production_schedule_id: schedule.id,
    previous_status: schedule.production_status,
    new_status: productionStatus,
    notes: notes || 'Production status updated by admin.',
    changed_by: adminId,
  });

  return updated;
}

export async function updateOrderNotes(
  id: string,
  notes: string,
  reason?: string,
  adminId?: string
) {
  const supabase = getSupabaseAdminClient();
  const existing = await getOrderById(id);

  const { data: updated, error } = await supabase
    .from('orders')
    .update({ notes })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'ORDER_NOTES_UPDATE_FAILED');

  await supabase.from('order_change_history').insert({
    order_id: id,
    field_name: 'notes',
    previous_value: existing.notes,
    new_value: notes,
    change_reason: reason || 'Internal notes updated by admin.',
    changed_by: adminId,
  });

  return updated;
}

export async function getOrderHistory(orderId: string) {
  const order = await getOrderById(orderId);
  return {
    orderId: order.id,
    orderReference: order.order_reference,
    orderChanges: order.order_change_history ?? [],
    pricingAdjustments: order.pricing_adjustment_history ?? [],
    productionSchedule: order.production_schedules ?? null,
  };
}

export async function updateOrderDueDate(
  id: string,
  newDate: string,
  reason?: string,
  adminId?: string
) {
  const supabase = getSupabaseAdminClient();
  const existing = await getOrderById(id);

  const { data: updated, error } = await supabase
    .from('orders')
    .update({ current_expected_completion_date: newDate })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'ORDER_DUE_DATE_UPDATE_FAILED');

  await supabase.from('order_change_history').insert({
    order_id: id,
    field_name: 'current_expected_completion_date',
    previous_value: existing.current_expected_completion_date,
    new_value: newDate,
    change_reason: reason || 'Due date adjusted by admin.',
    changed_by: adminId,
  });

  return updated;
}

export async function updateOrderAdjustment(
  id: string,
  adjustmentInr: number,
  reason?: string,
  adminId?: string
) {
  const supabase = getSupabaseAdminClient();
  const existing = await getOrderById(id);
  const finalAmount = Number((Number(existing.original_amount_inr) + adjustmentInr).toFixed(2));
  if (finalAmount < 0) {
    throw new AppError('Final order amount cannot be negative.', 400, 'INVALID_ADJUSTMENT');
  }

  const { data: updated, error } = await supabase
    .from('orders')
    .update({
      adjustment_inr: adjustmentInr,
      final_amount_inr: finalAmount,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'ORDER_AMOUNT_UPDATE_FAILED');

  await supabase.from('pricing_adjustment_history').insert({
    order_id: id,
    previous_amount_inr: existing.final_amount_inr,
    new_amount_inr: finalAmount,
    adjustment_inr: adjustmentInr,
    change_reason: reason || 'Order amount adjusted by admin.',
    changed_by: adminId,
  });

  await supabase
    .from('invoices')
    .update({
      adjustment_inr: adjustmentInr,
      total_amount_inr: finalAmount,
    })
    .eq('order_id', id);

  return updated;
}
