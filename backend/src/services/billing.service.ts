import { AppError } from '../middleware/error.middleware';
import * as billingRepo from '../repositories/billing.repository';
import type { ListInvoicesQuery, RecordPaymentInput } from '../validators/billing.validator';

export function calculateInvoiceBalance(
  totalAmountInr: number,
  payments: Array<{ amount_inr: number }>
): {
  paidAmountInr: number;
  outstandingBalanceInr: number;
  derivedStatus: 'unpaid' | 'partial' | 'paid';
} {
  const totalCents = Math.round(Number(totalAmountInr) * 100);
  const paidCents = payments.reduce(
    (sum, p) => sum + Math.round(Number(p.amount_inr) * 100),
    0
  );
  const outstandingCents = Math.max(0, totalCents - paidCents);

  let derivedStatus: 'unpaid' | 'partial' | 'paid' = 'unpaid';
  if (paidCents >= totalCents && totalCents > 0) {
    derivedStatus = 'paid';
  } else if (paidCents > 0) {
    derivedStatus = 'partial';
  }

  return {
    paidAmountInr: Number((paidCents / 100).toFixed(2)),
    outstandingBalanceInr: Number((outstandingCents / 100).toFixed(2)),
    derivedStatus,
  };
}

function enrichInvoice(invoice: billingRepo.InvoiceRow) {
  const balance = calculateInvoiceBalance(
    invoice.total_amount_inr,
    invoice.payment_records ?? []
  );
  return {
    ...invoice,
    paid_amount_inr: balance.paidAmountInr,
    outstanding_balance_inr: balance.outstandingBalanceInr,
  };
}

export async function listInvoices(query: ListInvoicesQuery) {
  const res = await billingRepo.findAllInvoices(query);
  return {
    ...res,
    items: res.items.map(enrichInvoice),
  };
}

export async function getInvoiceById(id: string) {
  const invoice = await billingRepo.findInvoiceById(id);
  if (!invoice) throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  return enrichInvoice(invoice);
}

export async function getInvoiceByOrderId(orderId: string) {
  const invoice = await billingRepo.findInvoiceByOrderId(orderId);
  if (!invoice) throw new AppError('Invoice not found for order.', 404, 'INVOICE_NOT_FOUND');
  return enrichInvoice(invoice);
}

export async function recordPayment(
  invoiceId: string,
  input: RecordPaymentInput,
  adminId?: string
) {
  const invoice = await billingRepo.findInvoiceById(invoiceId);
  if (!invoice) throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');

  const currentBalance = calculateInvoiceBalance(
    invoice.total_amount_inr,
    invoice.payment_records ?? []
  );

  if (input.amount_inr > currentBalance.outstandingBalanceInr + 0.001) {
    throw new AppError(
      `Payment of ₹${input.amount_inr} exceeds outstanding balance of ₹${currentBalance.outstandingBalanceInr}.`,
      400,
      'PAYMENT_EXCEEDS_BALANCE'
    );
  }

  const payment = await billingRepo.insertPaymentRecord(invoiceId, input, adminId);

  const nextBalance = calculateInvoiceBalance(invoice.total_amount_inr, [
    ...(invoice.payment_records ?? []),
    { amount_inr: input.amount_inr },
  ]);

  const updatedInvoice = await billingRepo.updateInvoicePaymentStatus(
    invoiceId,
    nextBalance.derivedStatus
  );

  return {
    payment,
    invoice: {
      ...updatedInvoice,
      paid_amount_inr: nextBalance.paidAmountInr,
      outstanding_balance_inr: nextBalance.outstandingBalanceInr,
    },
  };
}
