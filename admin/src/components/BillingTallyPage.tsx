import { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Download,
  RefreshCw,
  Send,
  Server,
  X,
} from 'lucide-react';
import { checkTallyStatus, syncOrderToTallyBackend } from '../services/adminApi';
import type { OrderRecord } from '../types/admin';

interface BillingTallyPageProps {
  orders: OrderRecord[];
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateSalesVoucherXml(order: OrderRecord): string {
  const tallyDate = order.orderDate.replace(/-/g, '');
  const party = escapeXml(order.customerName);
  const amount = Number(order.amountInr).toFixed(2);
  const itemName = escapeXml(`Aari Design ${order.designNumber} (${order.selectedColorName})`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>Diya Boutique Vellore</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="Sales" ACTION="Create">
            <DATE>${tallyDate}</DATE>
            <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
            <VOUCHERNUMBER>${escapeXml(order.orderRef)}</VOUCHERNUMBER>
            <PARTYLEDGERNAME>${party}</PARTYLEDGERNAME>
            <NARRATION>${escapeXml(`Diya Boutique Vellore Order ${order.orderRef}`)}</NARRATION>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${party}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-${amount}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Aari Couture Sales</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${amount}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLINVENTORYENTRIES.LIST>
              <STOCKITEMNAME>${itemName}</STOCKITEMNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <RATE>${amount}/Nos</RATE>
              <AMOUNT>${amount}</AMOUNT>
              <ACTUALQTY>1 Nos</ACTUALQTY>
              <BILLEDQTY>1 Nos</BILLEDQTY>
            </ALLINVENTORYENTRIES.LIST>
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}

export function BillingTallyPage({ orders }: BillingTallyPageProps) {
  const [tallyMessage, setTallyMessage] = useState<string>(
    'TallyPrime XML Server (port 9000) not checked yet. You can preview or download Sales Voucher XML anytime.'
  );
  const [tallyReachable, setTallyReachable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [previewOrder, setPreviewOrder] = useState<OrderRecord | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const totalBillingInr = orders.reduce((sum, o) => sum + o.amountInr, 0);

  const handleCheckTally = async () => {
    setChecking(true);
    const result = await checkTallyStatus();
    setTallyReachable(result.reachable);
    setTallyMessage(result.message);
    setChecking(false);
  };

  const handleDownloadXml = (order: OrderRecord) => {
    const xml = generateSalesVoucherXml(order);
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tally-voucher-${order.orderRef}.xml`;
    a.click();
    URL.revokeObjectURL(url);
    setSyncNotice(`Downloaded TallyPrime Sales Voucher XML for ${order.orderRef}.`);
  };

  const handlePushTally = async (order: OrderRecord) => {
    setSyncNotice(null);
    const res = await syncOrderToTallyBackend(order.orderRef);
    setSyncNotice(res.message);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary + TallyPrime Connection Card */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
            Total Order Billing
          </p>
          <p className="font-editorial mt-2 text-[36px] font-normal leading-none text-[#722F43]">
            ₹{totalBillingInr.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-xs text-[#28231F]/65">
            Across {orders.length} boutique orders (inclusive of admin adjustments)
          </p>
        </div>

        <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B08D57]/40 bg-[#E8DCC8]/55 text-[#722F43]">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-editorial text-[22px] font-normal text-[#28231F]">
                    TallyPrime XML Gateway
                  </h2>
                  {tallyReachable !== null && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                        tallyReachable
                          ? 'bg-[#087A55]/10 text-[#087A55]'
                          : 'bg-[#B08D57]/15 text-[#7c5f32]'
                      }`}
                    >
                      {tallyReachable ? 'Connected' : 'Offline'}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#28231F]/75">{tallyMessage}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckTally}
              disabled={checking}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-4 py-2 text-xs font-medium text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking...' : 'Check TallyPrime'}</span>
            </button>
          </div>
        </div>
      </div>

      {syncNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#B08D57]/45 bg-[#E8DCC8]/40 px-4 py-3 text-xs font-medium text-[#28231F]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#722F43]" />
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Orders Billing & Tally Voucher Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs">
        <div className="border-b border-[#D9C7AD]/60 px-5 py-4">
          <h2 className="font-editorial text-[24px] font-normal text-[#28231F]">
            Sales Vouchers &amp; TallyPrime Export
          </h2>
          <p className="text-xs text-[#28231F]/65">
            Export standard TallyPrime Sales Voucher XML files for direct import (`Gateway of Tally
            → Import Data → Vouchers`) or push via the backend XML gateway.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#D9C7AD]/60 bg-[#F8F5EF] text-[11px] font-semibold tracking-[0.1em] uppercase text-[#28231F]/65">
                <th className="px-5 py-3">Order Ref</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Design &amp; Shade</th>
                <th className="px-5 py-3">Original</th>
                <th className="px-5 py-3">Adjustment</th>
                <th className="px-5 py-3">Invoice Total</th>
                <th className="px-5 py-3 text-right">TallyPrime Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9C7AD]/45 text-sm">
              {orders.map((order) => (
                <tr key={order.orderRef} className="hover:bg-[#F8F5EF]/60">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#28231F]">
                    {order.orderRef}
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-[#28231F]/85">
                    {order.customerName}
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-[#28231F]/85">
                    Design {order.designNumber} · {order.selectedColorName}
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-[#28231F]/70">
                    ₹{order.originalDesignPriceInr.toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-[#28231F]/70">
                    {order.additionalChargesInr === 0
                      ? '—'
                      : `${order.additionalChargesInr > 0 ? '+' : ''}₹${order.additionalChargesInr.toLocaleString('en-IN')}`}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-[#722F43]">
                    ₹{order.amountInr.toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewOrder(order)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-3 py-1.5 text-xs font-medium text-[#28231F] hover:border-[#B08D57]"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        <span>XML</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadXml(order)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#B08D57]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#722F43] hover:bg-[#E8DCC8]/40"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePushTally(order)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#722F43] px-3 py-1.5 text-xs font-medium text-[#F8F5EF] hover:bg-[#5b2334]"
                      >
                        <Send className="h-3 w-3" />
                        <span>Sync</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* XML Preview Modal */}
      {previewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#28231F]/45 backdrop-blur-xs"
            onClick={() => setPreviewOrder(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`TallyPrime XML for ${previewOrder.orderRef}`}
            className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
                  TallyPrime Sales Voucher XML
                </p>
                <h3 className="font-editorial text-[24px] font-normal text-[#28231F]">
                  {previewOrder.orderRef}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                aria-label="Close XML preview"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto bg-[#28231F] p-5 font-mono text-xs leading-relaxed text-[#E8DCC8]">
              {generateSalesVoucherXml(previewOrder)}
            </pre>
            <div className="flex justify-end gap-2 border-t border-[#D9C7AD]/70 bg-white px-6 py-3.5">
              <button
                type="button"
                onClick={() => handleDownloadXml(previewOrder)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#722F43] px-4 py-2 text-xs font-medium text-[#F8F5EF]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download XML File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
