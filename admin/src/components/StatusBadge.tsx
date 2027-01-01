import type { DesignAvailability, OrderProductionStatus } from '../types/admin';

type BadgeStatus = DesignAvailability | OrderProductionStatus;

const STATUS_STYLES: Record<BadgeStatus, string> = {
  Available: 'border-[#087A55]/30 bg-[#087A55]/10 text-[#087A55]',
  Completed: 'border-[#087A55]/30 bg-[#087A55]/10 text-[#087A55]',
  'In Progress': 'border-[#722F43]/30 bg-[#722F43]/10 text-[#722F43]',
  Pending: 'border-[#B08D57]/40 bg-[#B08D57]/15 text-[#7c5f32]',
  Paused: 'border-[#B08D57]/40 bg-[#E8DCC8]/70 text-[#7c5f32]',
  Draft: 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/65',
};

export function StatusBadge({ status }: { status: BadgeStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {status}
    </span>
  );
}

/**
 * Refined boutique monogram swatch thumbnail for Aari Design records in Admin.
 * Keeps admin/ fully self-contained without copying or mutating frontend/ assets.
 */
export function DesignMonogram({
  designNumber,
  accentHex,
  size = 'md',
}: {
  designNumber: string;
  accentHex: string;
  size?: 'sm' | 'md';
}) {
  const dims = size === 'sm' ? 'h-10 w-10 text-xs' : 'h-12 w-12 text-sm';
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#B08D57]/45 shadow-xs ${dims}`}
      style={{
        background: `linear-gradient(145deg, ${accentHex} 0%, #28231F 135%)`,
      }}
      aria-label={`Design ${designNumber} swatch`}
    >
      <span className="font-editorial font-semibold tracking-wider text-[#F8F5EF]">
        {designNumber}
      </span>
      <span
        className="pointer-events-none absolute inset-[3px] rounded-lg border border-[#E8DCC8]/35"
        aria-hidden="true"
      />
    </div>
  );
}
