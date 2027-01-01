import type { CollectionRecord } from '../types/admin';

export function CollectionsPage({ collections }: { collections: CollectionRecord[] }) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/80">
        <strong>10 Collections · 500 Future Design Slots (Demo):</strong> Each collection holds 1
        active sample design and 5 reserved placeholders for demonstration.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {collections.map((col) => {
          const filledPct = (col.activeDesigns / col.totalCapacity) * 100;
          return (
            <article
              key={col.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/60 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#722F43]">
                    {col.rangeLabel}
                  </span>
                  <span className="font-mono text-xs text-[#28231F]/55">#{col.number}</span>
                </div>
                <h2 className="font-editorial mt-3 text-[22px] font-normal text-[#28231F] sm:text-[26px]">
                  {col.name}
                </h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#28231F]/70">
                  {col.description}
                </p>
              </div>

              <div className="mt-5 border-t border-[#D9C7AD]/50 pt-4">
                <div className="flex items-center justify-between text-[11px] text-[#28231F]/75">
                  <span>
                    {col.activeDesigns} Active · {col.placeholderSlots} Coming Soon
                  </span>
                  <span className="font-semibold text-[#722F43]">
                    {col.activeDesigns} / {col.totalCapacity} Slots
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8DCC8]">
                  <div
                    className="h-full rounded-full bg-[#B08D57]"
                    style={{ width: `${Math.max(4, filledPct)}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
