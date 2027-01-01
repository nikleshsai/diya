import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';
import * as orderRepo from '../repositories/order.repository';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toTallyDate(isoDate: string): string {
  return isoDate.slice(0, 10).replace(/-/g, '');
}

export async function checkTallyPrimeStatus() {
  if (!env.TALLYPRIME_URL) {
    return {
      configured: false,
      reachable: false,
      companyName: env.TALLY_COMPANY_NAME,
      message: 'TALLYPRIME_URL is not configured in backend/.env.',
    };
  }

  try {
    const res = await fetch(env.TALLYPRIME_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC><REPORTNAME>List of Companies</REPORTNAME></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`,
      signal: AbortSignal.timeout(3000),
    });
    return {
      configured: true,
      reachable: res.ok,
      companyName: env.TALLY_COMPANY_NAME,
      message: res.ok
        ? 'TallyPrime XML Server is reachable.'
        : `TallyPrime responded with HTTP ${res.status}.`,
    };
  } catch {
    return {
      configured: true,
      reachable: false,
      companyName: env.TALLY_COMPANY_NAME,
      message: 'TallyPrime XML Server is not reachable on the configured local port.',
    };
  }
}

export async function buildTallySalesVoucherXml(orderId: string): Promise<{
  orderReference: string;
  xml: string;
}> {
  const order = await orderRepo.findOrderById(orderId);
  if (!order) {
    throw new AppError('Order not found for TallyPrime export.', 404, 'ORDER_NOT_FOUND');
  }

  const orderRec = order as {
    order_reference: string;
    created_at: string;
    final_amount_inr: number;
    customers?: { full_name?: string } | null;
    order_items?: Array<{
      design_number: string;
      design_name: string;
      selected_color_name: string;
      quantity: number;
      unit_price_inr: number;
      item_subtotal_inr: number;
    }>;
  };

  const tallyDate = toTallyDate(orderRec.created_at);
  const partyName = escapeXml(orderRec.customers?.full_name || 'Walk-in Boutique Customer');
  const companyName = escapeXml(env.TALLY_COMPANY_NAME);
  const amount = Number(orderRec.final_amount_inr).toFixed(2);
  const items = orderRec.order_items ?? [];

  const inventoryEntries = items
    .map(
      (item) => `
          <ALLINVENTORYENTRIES.LIST>
            <STOCKITEMNAME>${escapeXml(`Aari Design ${item.design_number} (${item.selected_color_name})`)}</STOCKITEMNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <RATE>${Number(item.unit_price_inr).toFixed(2)}/Nos</RATE>
            <AMOUNT>${Number(item.item_subtotal_inr).toFixed(2)}</AMOUNT>
            <ACTUALQTY>${item.quantity} Nos</ACTUALQTY>
            <BILLEDQTY>${item.quantity} Nos</BILLEDQTY>
          </ALLINVENTORYENTRIES.LIST>`
    )
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${companyName}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="Sales" ACTION="Create">
            <DATE>${tallyDate}</DATE>
            <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
            <VOUCHERNUMBER>${escapeXml(orderRec.order_reference)}</VOUCHERNUMBER>
            <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
            <NARRATION>${escapeXml(`Diya Boutique Vellore Order ${orderRec.order_reference}`)}</NARRATION>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${partyName}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-${amount}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Aari Couture Sales</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${amount}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>${inventoryEntries}
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

  return {
    orderReference: orderRec.order_reference,
    xml,
  };
}

export async function pushOrderToTallyPrime(orderId: string) {
  if (!env.TALLYPRIME_URL) {
    throw new AppError(
      'TALLYPRIME_URL is not configured. Download the XML voucher or configure TALLYPRIME_URL.',
      400,
      'TALLY_NOT_CONFIGURED'
    );
  }

  const { orderReference, xml } = await buildTallySalesVoucherXml(orderId);

  try {
    const response = await fetch(env.TALLYPRIME_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: xml,
      signal: AbortSignal.timeout(5000),
    });
    const responseText = await response.text();
    if (!response.ok) {
      throw new AppError(
        `TallyPrime rejected voucher (${response.status}).`,
        502,
        'TALLY_SYNC_FAILED'
      );
    }
    return {
      orderReference,
      synced: true,
      tallyResponse: responseText.slice(0, 500),
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      'Could not reach TallyPrime XML Server. Ensure TallyPrime is running with XML Server enabled.',
      503,
      'TALLY_UNREACHABLE'
    );
  }
}
