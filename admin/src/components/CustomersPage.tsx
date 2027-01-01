import { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import type { CustomerRecord } from '../types/admin';

export function CustomersPage({ customers }: { customers: CustomerRecord[] }) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.customerRef.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/80">
        <strong>Customer Directory (Demo):</strong> Sample anonymized boutique references only. No
        personal customer data is fetched from a backend.
      </div>

      <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-4 shadow-xs">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B08D57]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer ref, name, or city..."
            aria-label="Search customers"
            className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] py-2.5 pl-10 pr-4 text-xs text-[#28231F] focus:border-[#B08D57] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#B08D57]/55 bg-white p-12 text-center">
          <Users className="h-7 w-7 text-[#B08D57]" />
          <p className="font-editorial mt-3 text-[24px] font-normal text-[#28231F] sm:text-[28px]">
            No Matching Customers
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#D9C7AD]/60 bg-[#F8F5EF] text-[10px] font-semibold tracking-[0.16em] uppercase text-[#28231F]/60">
                <tr>
                  <th className="px-5 py-3">Customer Ref</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3">Preferred Shade</th>
                  <th className="px-5 py-3">Demo Orders</th>
                  <th className="px-5 py-3">Last Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C7AD]/45">
                {filtered.map((customer) => (
                  <tr key={customer.customerRef} className="hover:bg-[#F8F5EF]/70">
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#722F43]">
                      {customer.customerRef}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#28231F]">{customer.name}</td>
                    <td className="px-5 py-3.5 text-[#28231F]/75">{customer.city}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[#28231F]/80">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: customer.preferredShadeHex }}
                        />
                        {customer.preferredShade}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#28231F]">
                      {customer.totalOrders}
                    </td>
                    <td className="px-5 py-3.5 text-[#28231F]/75">{customer.lastOrderDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
