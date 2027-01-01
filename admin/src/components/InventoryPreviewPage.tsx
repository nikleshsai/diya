import { useMemo, useState } from 'react';
import { CheckCircle2, Edit3, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { DesignFormModal } from './DesignFormModal';
import { DesignMonogram, StatusBadge } from './StatusBadge';
import type { AariDesignRecord, CollectionRecord, DesignAvailability } from '../types/admin';

interface InventoryPreviewPageProps {
  designs: AariDesignRecord[];
  collections: CollectionRecord[];
  activeColorCount: number;
  onToggleAvailability: (id: string) => void;
  onSaveDesign: (design: AariDesignRecord, isNew: boolean, previousId?: string) => void;
  onDeleteDesign: (id: string) => void;
}

export function InventoryPreviewPage({
  designs,
  collections,
  activeColorCount,
  onToggleAvailability,
  onSaveDesign,
  onDeleteDesign,
}: InventoryPreviewPageProps) {
  const [query, setQuery] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DesignAvailability>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingDesign, setEditingDesign] = useState<AariDesignRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AariDesignRecord | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return designs.filter((d) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        d.designNumber.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.collectionName.toLowerCase().includes(q);
      const matchesCol = collectionFilter === 'all' || d.collectionId === collectionFilter;
      const matchesStatus = statusFilter === 'all' || d.availability === statusFilter;
      return matchesQuery && matchesCol && matchesStatus;
    });
  }, [designs, query, collectionFilter, statusFilter]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleSave = (design: AariDesignRecord, isNew: boolean, previousId?: string) => {
    onSaveDesign(design, isNew, previousId);
    setFormOpen(false);
    setEditingDesign(null);
    showToast(
      isNew
        ? `Design No. ${design.designNumber} added (₹${design.basePriceInr.toLocaleString('en-IN')}, ${activeColorCount} central shades).`
        : `Design No. ${design.designNumber} updated (₹${design.basePriceInr.toLocaleString('en-IN')}, ${activeColorCount} central shades).`
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onDeleteDesign(deleteTarget.id);
    showToast(`Design No. ${deleteTarget.designNumber} removed from local demo inventory.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/80">
        <span>
          <strong>Aari Design Management (Demo):</strong> Supports up to 500 designs across 10
          collections. Changes persist in local browser storage only (not synced to the customer
          frontend without a backend).
        </span>

        <button
          type="button"
          onClick={() => {
            setEditingDesign(null);
            setFormOpen(true);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#722F43] px-4 py-2 text-[13px] font-medium text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Aari Design</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#087A55]/30 bg-[#087A55]/10 px-4 py-3 text-xs font-medium text-[#174A36]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#087A55]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D9C7AD]/85 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B08D57]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search design number, ID, or title..."
            aria-label="Search Aari designs"
            className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] py-2.5 pl-10 pr-4 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
          />
        </div>

        <select
          value={collectionFilter}
          onChange={(e) => setCollectionFilter(e.target.value)}
          aria-label="Filter by collection"
          className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
        >
          <option value="all">All Collections</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.rangeLabel})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | DesignAvailability)}
          aria-label="Filter by availability"
          className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Paused">Paused</option>
          <option value="Draft">Draft</option>
        </select>
      </div>

      {/* Inventory Table */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#B08D57]/55 bg-white p-12 text-center">
          <Sparkles className="h-7 w-7 text-[#B08D57]" />
          <p className="font-editorial mt-3 text-[24px] font-normal text-[#28231F] sm:text-[28px]">
            No Matching Aari Designs
          </p>
          <p className="mt-1 text-[14px] text-[#28231F]/65">
            Try clearing your search or click &ldquo;Add Aari Design&rdquo; to create a new entry.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#D9C7AD]/85 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-[#D9C7AD]/60 bg-[#F8F5EF] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
                <tr>
                  <th className="px-5 py-3">Design</th>
                  <th className="px-5 py-3">Collection</th>
                  <th className="px-5 py-3">Work Days</th>
                  <th className="px-5 py-3">Shades</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Availability</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C7AD]/45">
                {filtered.map((design) => (
                  <tr key={design.id} className="transition-colors hover:bg-[#F8F5EF]/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {design.imageDataUrl ? (
                          <img
                            src={design.imageDataUrl}
                            alt={`Design ${design.designNumber}`}
                            className="h-10 w-10 shrink-0 rounded-xl border border-[#B08D57]/45 object-cover"
                          />
                        ) : (
                          <DesignMonogram
                            designNumber={design.designNumber}
                            accentHex={design.accentHex}
                            size="sm"
                          />
                        )}
                        <div>
                          <p className="text-[14px] font-semibold text-[#28231F]">
                            Design No. {design.designNumber}
                          </p>
                          <p className="text-xs text-[#28231F]/65">{design.title}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#28231F]/80">
                      {design.collectionName}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#28231F]/80">
                      {design.minimumWorkingDays} days
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#28231F]/80">
                      {activeColorCount} central shades
                    </td>
                    <td className="px-5 py-3.5 text-[14px] font-semibold text-[#722F43]">
                      ₹{design.basePriceInr.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleAvailability(design.id)}
                        title="Click to cycle availability status"
                        className="cursor-pointer"
                      >
                        <StatusBadge status={design.availability} />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDesign(design);
                            setFormOpen(true);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#B08D57]/55 bg-[#F8F5EF] px-3 py-1.5 text-xs font-medium text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(design)}
                          aria-label={`Delete Design ${design.designNumber}`}
                          className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] p-1.5 text-[#28231F]/65 hover:border-[#C51E32] hover:text-[#C51E32]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Design Modal */}
      <DesignFormModal
        open={formOpen}
        editingDesign={editingDesign}
        collections={collections}
        existingDesigns={designs}
        activeColorCount={activeColorCount}
        onClose={() => {
          setFormOpen(false);
          setEditingDesign(null);
        }}
        onSave={handleSave}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#28231F]/45 backdrop-blur-xs"
            onClick={() => setDeleteTarget(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete design"
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#B08D57]/50 bg-[#F8F5EF] p-6 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#C51E32]/12 text-[#C51E32]">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="font-editorial mt-4 text-[26px] font-normal text-[#28231F]">
              Delete Design No. {deleteTarget.designNumber}?
            </h3>
            <p className="mt-2 text-[14px] text-[#28231F]/70">
              This removes the design from the local Admin demo inventory. You can restore defaults
              anytime.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-full border border-[#D9C7AD] bg-white px-5 py-2 text-[13px] font-medium text-[#28231F]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="cursor-pointer rounded-full bg-[#C51E32] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#9B111E]"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
