import { ReceiptIndianRupee, Settings, ShieldAlert } from 'lucide-react';

interface PlaceholderPageProps {
  variant: 'billing' | 'settings';
}

export function PlaceholderPage({ variant }: PlaceholderPageProps) {
  if (variant === 'billing') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-[2rem] border border-dashed border-[#B08D57]/60 bg-white p-8 text-center shadow-xs sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/55 text-[#722F43]">
            <ReceiptIndianRupee className="h-8 w-8" />
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/45 bg-[#F8F5EF] px-3 py-1 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#722F43]">
            Placeholder · Future Backend Phase
          </span>
          <h2 className="font-editorial mt-3 text-[26px] font-normal text-[#28231F] sm:text-[30px]">
            Billing &amp; TallyPrime Integration
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-[#28231F]/75 sm:text-[15px]">
            This navigation destination is reserved for future billing exports, GST invoicing, and
            TallyPrime synchronization once the backend service is implemented.
          </p>

          <div className="mx-auto mt-6 flex max-w-lg items-start gap-3 rounded-2xl border border-[#722F43]/20 bg-[#F8F5EF] p-4 text-left text-xs text-[#28231F]/80">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#722F43]" />
            <span>
              <strong>Not Implemented Yet:</strong> No TallyPrime connectivity, accounting
              operations, payment processing, or credential storage is present in this Admin
              Foundation.
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-[2rem] border border-dashed border-[#B08D57]/60 bg-white p-8 text-center shadow-xs sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/55 text-[#722F43]">
          <Settings className="h-8 w-8" />
        </div>
        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/45 bg-[#F8F5EF] px-3 py-1 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#722F43]">
          Placeholder · Read-Only Preview
        </span>
        <h2 className="font-editorial mt-3 text-[26px] font-normal text-[#28231F] sm:text-[30px]">
          Boutique Settings
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-[#28231F]/75 sm:text-[15px]">
          Future backend-connected settings for daily production capacity (currently fixed at 3
          blouses/day in demo), working days, holiday calendar, and staff access roles will live
          here.
        </p>

        <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
          <div className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] p-4">
            <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#B08D57]">
              Atelier Name
            </p>
            <p className="mt-1 text-sm font-medium text-[#28231F]">Diya Boutique, Vellore</p>
          </div>
          <div className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] p-4">
            <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#B08D57]">
              Daily Capacity Rule
            </p>
            <p className="mt-1 text-sm font-medium text-[#28231F]">Max 3 Blouses / Day</p>
          </div>
        </div>
      </div>
    </div>
  );
}
