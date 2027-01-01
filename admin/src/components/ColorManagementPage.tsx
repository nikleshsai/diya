import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Edit3,
  Palette,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import {
  COLOR_FAMILIES,
  buildCustomerColorPalettePayload,
} from '../data/masterColorLibrary';
import { ColorShadeModal } from './ColorShadeModal';
import type { ColorFamily, MasterColorShade } from '../types/admin';

interface ColorManagementPageProps {
  shades: MasterColorShade[];
  onSaveShade: (shade: MasterColorShade, isNew: boolean) => void;
  onToggleShadeActive: (id: string) => void;
  onDeleteShade: (id: string) => void;
}

export function ColorManagementPage({
  shades,
  onSaveShade,
  onToggleShadeActive,
  onDeleteShade,
}: ColorManagementPageProps) {
  const [query, setQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState<'all' | ColorFamily>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShade, setEditingShade] = useState<MasterColorShade | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MasterColorShade | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showContract, setShowContract] = useState(false);

  const activeCount = useMemo(() => shades.filter((s) => s.is_active).length, [shades]);
  const inactiveCount = shades.length - activeCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shades.filter((s) => {
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.hex_code.toLowerCase().includes(q) ||
        s.family.toLowerCase().includes(q);
      const matchesFamily = familyFilter === 'all' || s.family === familyFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? s.is_active : !s.is_active);
      return matchesQuery && matchesFamily && matchesStatus;
    });
  }, [shades, query, familyFilter, statusFilter]);

  const customerContract = useMemo(() => buildCustomerColorPalettePayload(shades), [shades]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleSave = (shade: MasterColorShade, isNew: boolean) => {
    onSaveShade(shade, isNew);
    setModalOpen(false);
    setEditingShade(null);
    showToast(
      isNew
        ? `Added "${shade.name}" (${shade.hex_code}) to the master colour library.`
        : `Updated "${shade.name}" (${shade.hex_code}) across the master library.`
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onDeleteShade(deleteTarget.id);
    showToast(`Deleted "${deleteTarget.name}" from the master colour library.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Centralized Architecture Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/85">
        <span>
          <strong>One Master Colour Library → All Aari Designs:</strong> All active shades below are
          shared centrally across every Aari design (001–500). No per-design colour assignment is
          used.
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowContract((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-3.5 py-2 text-xs font-medium text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{showContract ? 'Hide Customer Contract' : 'Customer Palette Contract'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingShade(null);
              setModalOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#722F43] px-4 py-2 text-[13px] font-medium text-[#F8F5EF] hover:bg-[#5c2435]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Shade</span>
          </button>
        </div>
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

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
            Total Shades
          </p>
          <p className="font-editorial mt-2 text-[36px] font-normal leading-none text-[#28231F]">
            {shades.length}
          </p>
          <p className="mt-1.5 text-xs text-[#28231F]/65">Master boutique library</p>
        </div>

        <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
            Active Shades
          </p>
          <p className="font-editorial mt-2 text-[36px] font-normal leading-none text-[#087A55]">
            {activeCount}
          </p>
          <p className="mt-1.5 text-xs text-[#28231F]/65">Available across all designs</p>
        </div>

        <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
            Inactive Shades
          </p>
          <p className="font-editorial mt-2 text-[36px] font-normal leading-none text-[#722F43]">
            {inactiveCount}
          </p>
          <p className="mt-1.5 text-xs text-[#28231F]/65">Hidden from customer palette</p>
        </div>

        <div className="rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#28231F]/60">
            Colour Families
          </p>
          <p className="font-editorial mt-2 text-[36px] font-normal leading-none text-[#B08D57]">
            {COLOR_FAMILIES.length}
          </p>
          <p className="mt-1.5 text-xs text-[#28231F]/65">Structured categories</p>
        </div>
      </div>

      {/* Optional Customer Integration Contract Preview */}
      {showContract && (
        <div className="rounded-2xl border border-[#B08D57]/45 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9C7AD]/60 pb-3">
            <div>
              <h2 className="font-editorial text-[22px] font-normal text-[#28231F]">
                Customer Colour Palette Contract (Future Backend Payload)
              </h2>
              <p className="text-xs text-[#28231F]/65">
                Live JSON structure derived from {customerContract.totalActiveShades} active shades
                grouped by family for the customer recolouring engine.
              </p>
            </div>
          </div>
          <pre className="mt-3 max-h-60 overflow-auto rounded-xl bg-[#F8F5EF] p-3.5 font-mono text-[11px] text-[#28231F]/85">
            {JSON.stringify(
              {
                totalActiveShades: customerContract.totalActiveShades,
                families: customerContract.families.slice(0, 3),
                note: 'Showing first 3 families preview...',
              },
              null,
              2
            )}
          </pre>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D9C7AD]/85 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B08D57]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shade name, HEX code, or family..."
            aria-label="Search colour shades"
            className="w-full rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] py-2.5 pl-10 pr-4 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
          />
        </div>

        <select
          value={familyFilter}
          onChange={(e) => setFamilyFilter(e.target.value as 'all' | ColorFamily)}
          aria-label="Filter by colour family"
          className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
        >
          <option value="all">All 14 Colour Families</option>
          {COLOR_FAMILIES.map((fam) => (
            <option key={fam} value={fam}>
              {fam}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          aria-label="Filter by active status"
          className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {/* Swatch Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#B08D57]/55 bg-white p-12 text-center">
          <Palette className="h-7 w-7 text-[#B08D57]" />
          <p className="font-editorial mt-3 text-[24px] font-normal text-[#28231F]">
            No Matching Colour Shades
          </p>
          <p className="mt-1 text-[14px] text-[#28231F]/65">
            Try clearing your search or selecting a different colour family.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((shade) => (
            <article
              key={shade.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition-all ${
                shade.is_active
                  ? 'border-[#D9C7AD]/85 hover:border-[#B08D57]'
                  : 'border-dashed border-[#D9C7AD] opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="h-14 w-14 shrink-0 rounded-2xl border border-black/15 shadow-inner"
                    style={{ backgroundColor: shade.hex_code }}
                    aria-label={`${shade.name} swatch`}
                  />
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                      shade.is_active
                        ? 'bg-[#087A55]/10 text-[#087A55]'
                        : 'bg-[#D9C7AD]/45 text-[#28231F]/65'
                    }`}
                  >
                    {shade.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p className="mt-3 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#B08D57]">
                  {shade.family}
                </p>
                <h3 className="font-editorial mt-0.5 text-[22px] font-normal leading-snug text-[#28231F]">
                  {shade.name}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-[#28231F]/65">{shade.hex_code}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#D9C7AD]/50 pt-3">
                <button
                  type="button"
                  onClick={() => onToggleShadeActive(shade.id)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    shade.is_active
                      ? 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/80 hover:border-[#722F43] hover:text-[#722F43]'
                      : 'border-[#087A55]/40 bg-[#087A55]/10 text-[#087A55]'
                  }`}
                >
                  <Power className="h-3 w-3" />
                  <span>{shade.is_active ? 'Deactivate' : 'Activate'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingShade(shade);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${shade.name}`}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(shade)}
                    aria-label={`Delete ${shade.name}`}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/65 hover:border-[#C51E32] hover:text-[#C51E32]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Shade Modal */}
      <ColorShadeModal
        open={modalOpen}
        editingShade={editingShade}
        existingShades={shades}
        onClose={() => {
          setModalOpen(false);
          setEditingShade(null);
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
            aria-label="Confirm delete colour shade"
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#B08D57]/50 bg-[#F8F5EF] p-6 text-center shadow-2xl"
          >
            <div
              className="mx-auto h-14 w-14 rounded-full border-2 border-[#B08D57]"
              style={{ backgroundColor: deleteTarget.hex_code }}
            />
            <h3 className="font-editorial mt-4 text-[26px] font-normal text-[#28231F]">
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h3>
            <p className="mt-2 text-[14px] text-[#28231F]/75">
              Deleting this shade removes it from the available customer palette across all Aari
              designs.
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
                Yes, Delete Shade
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
