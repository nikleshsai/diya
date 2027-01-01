import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Power, Trash2, X } from 'lucide-react';
import type { CollectionRecord } from '../types/admin';

interface CollectionsPageProps {
  collections: CollectionRecord[];
  onSaveCollection: (col: CollectionRecord, isNew: boolean) => Promise<void>;
  onToggleStatus: (col: CollectionRecord) => Promise<void>;
  onDeleteCollection: (col: CollectionRecord, archiveOnly: boolean) => Promise<void>;
}

export function CollectionsPage({
  collections,
  onSaveCollection,
  onToggleStatus,
  onDeleteCollection,
}: CollectionsPageProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CollectionRecord | null>(null);
  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [rangeLabel, setRangeLabel] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openAdd = () => {
    setEditing(null);
    const nextNum = String(collections.length + 1).padStart(2, '0');
    setNumber(nextNum);
    setName(`Collection ${nextNum}`);
    setRangeLabel('');
    setDescription('');
    setDisplayOrder(String(collections.length + 1));
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (col: CollectionRecord) => {
    setEditing(col);
    setNumber(col.number);
    setName(col.name);
    setRangeLabel(col.rangeLabel);
    setDescription(col.description);
    setDisplayOrder(String(col.displayOrder ?? (Number(col.number) || 1)));
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const record: CollectionRecord = {
        id: editing?.id ?? `col-${Date.now()}`,
        number: number.trim(),
        name: name.trim(),
        rangeLabel: rangeLabel.trim(),
        description: description.trim(),
        activeDesigns: editing?.activeDesigns ?? 0,
        placeholderSlots: editing?.placeholderSlots ?? 5,
        totalCapacity: editing?.totalCapacity ?? 50,
        status: editing?.status ?? 'active',
        displayOrder: Number(displayOrder) || 0,
      };
      await onSaveCollection(record, !editing);
      setModalOpen(false);
      setFeedback(editing ? `Updated ${record.name}.` : `Created ${record.name}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save collection.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (col: CollectionRecord) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      await onDeleteCollection(col, col.activeDesigns > 0);
      setFeedback(
        col.activeDesigns > 0
          ? `Archived ${col.name} (it has ${col.activeDesigns} active design(s)).`
          : `Deleted ${col.name}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete collection.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#E8DCC8]/40 px-4 py-3 text-xs text-[#28231F]/80">
        <div>
          <strong>{collections.length} Collections:</strong> Manage boutique Aari collections,
          display order, and active/archived status directly in Supabase.
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#722F43] px-4 py-2 text-xs font-medium text-[#F8F5EF] hover:bg-[#5c2334]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Collection</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-[#087A55]/30 bg-[#087A55]/10 px-4 py-2.5 text-xs font-medium text-[#174A36]"
        >
          {feedback}
        </div>
      )}

      {errorMsg && !modalOpen && (
        <div
          role="alert"
          className="rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2.5 text-xs font-medium text-[#9B111E]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {collections.map((col) => {
          const filledPct = (col.activeDesigns / col.totalCapacity) * 100;
          const isActive = (col.status ?? 'active') === 'active';
          return (
            <article
              key={col.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D9C7AD]/85 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/60 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#722F43]">
                    {col.rangeLabel || `COL-${col.number}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        isActive
                          ? 'bg-[#087A55]/10 text-[#087A55]'
                          : 'bg-[#D9C7AD]/45 text-[#28231F]/65'
                      }`}
                    >
                      {col.status ?? 'active'}
                    </span>
                    <span className="font-mono text-xs text-[#28231F]/55">#{col.number}</span>
                  </div>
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

                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleStatus(col)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium ${
                      isActive
                        ? 'border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/80 hover:border-[#722F43]'
                        : 'border-[#087A55]/40 bg-[#087A55]/10 text-[#087A55]'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(col)}
                      aria-label={`Edit ${col.name}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-3 py-1.5 text-[11px] font-medium text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(col)}
                      aria-label={col.activeDesigns > 0 ? `Archive ${col.name}` : `Delete ${col.name}`}
                      title={col.activeDesigns > 0 ? 'Archive collection' : 'Delete collection'}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F]/65 hover:border-[#C51E32] hover:text-[#C51E32]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#28231F]/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit Collection' : 'Add Collection'}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#B08D57]/55 bg-[#F8F5EF] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 px-6 py-4">
              <h2 className="font-editorial text-[24px] font-normal text-[#28231F]">
                {editing ? `Edit ${editing.name}` : 'Add New Collection'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close collection modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2 text-xs font-medium text-[#9B111E]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#28231F]/80">
                    Collection Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="11"
                    className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3 py-2 text-sm text-[#28231F]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#28231F]/80">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3 py-2 text-sm text-[#28231F]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#28231F]/80">
                  Collection Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3 py-2 text-sm text-[#28231F]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#28231F]/80">
                  Design Range Label
                </label>
                <input
                  type="text"
                  value={rangeLabel}
                  onChange={(e) => setRangeLabel(e.target.value)}
                  placeholder="Designs 501–550"
                  className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3 py-2 text-sm text-[#28231F]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#28231F]/80">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3 py-2 text-sm text-[#28231F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-full border border-[#D9C7AD] bg-white px-4 py-2 text-xs font-medium text-[#28231F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-full bg-[#722F43] px-5 py-2 text-xs font-semibold text-[#F8F5EF] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
