import { useEffect, useState } from 'react';
import { Eye, ImagePlus, Palette, Sparkles, Trash2, X } from 'lucide-react';
import { DesignMonogram, StatusBadge } from './StatusBadge';
import type {
  AariDesignRecord,
  CollectionRecord,
  DesignAvailability,
} from '../types/admin';

interface DesignFormModalProps {
  open: boolean;
  editingDesign: AariDesignRecord | null;
  collections: CollectionRecord[];
  existingDesigns: AariDesignRecord[];
  activeColorCount: number;
  onClose: () => void;
  onSave: (design: AariDesignRecord, isNew: boolean, previousId?: string) => void;
}

export function DesignFormModal({
  open,
  editingDesign,
  collections,
  existingDesigns,
  activeColorCount,
  onClose,
  onSave,
}: DesignFormModalProps) {
  const isNew = !editingDesign;

  const [id, setId] = useState('');
  const [designNumber, setDesignNumber] = useState('');
  const [title, setTitle] = useState('Custom Aari Work Blouse');
  const [description, setDescription] = useState('');
  const [collectionId, setCollectionId] = useState('col-01');
  const [minimumWorkingDays, setMinimumWorkingDays] = useState('6');
  const [basePriceInr, setBasePriceInr] = useState('7250');
  const [availability, setAvailability] = useState<DesignAvailability>('Available');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [previewMode, setPreviewMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPreviewMode(false);
    setError(null);

    if (editingDesign) {
      setId(editingDesign.id);
      setDesignNumber(editingDesign.designNumber);
      setTitle(editingDesign.title);
      setDescription(editingDesign.description);
      setCollectionId(editingDesign.collectionId);
      setMinimumWorkingDays(String(editingDesign.minimumWorkingDays));
      setBasePriceInr(String(editingDesign.basePriceInr));
      setAvailability(editingDesign.availability);
      setImageDataUrl(editingDesign.imageDataUrl);
    } else {
      const nextNum = String(452 + existingDesigns.length).padStart(3, '0');
      setId(`diya-design-${nextNum}`);
      setDesignNumber(nextNum);
      setTitle('Custom Aari Work Blouse');
      setDescription(
        'Hand-worked Aari embroidery crafted in our Vellore atelier, automatically paired with the central master colour library.'
      );
      setCollectionId(collections[0]?.id ?? 'col-01');
      setMinimumWorkingDays('6');
      setBasePriceInr('7250');
      setAvailability('Available');
      setImageDataUrl(undefined);
    }
  }, [open, editingDesign, collections, existingDesigns.length]);

  if (!open) return null;

  const selectedCollection = collections.find((c) => c.id === collectionId) ?? collections[0];
  const primaryColorHex = editingDesign?.accentHex ?? '#722F43';

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (.jpg, .png, .webp).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = id.trim();
    const cleanNum = designNumber.trim();
    const cleanTitle = title.trim();
    const days = Number(minimumWorkingDays);
    const price = Number(basePriceInr);

    if (!cleanId || !cleanNum || !cleanTitle) {
      setError('Design ID, Design Number, and Design Name are required.');
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 60) {
      setError('Minimum working duration must be between 1 and 60 days.');
      return;
    }
    if (!Number.isFinite(price) || price < 100) {
      setError('Please enter a valid price in Indian Rupees (₹100 or higher).');
      return;
    }

    const duplicateId = existingDesigns.some(
      (d) => d.id.toLowerCase() === cleanId.toLowerCase() && d.id !== editingDesign?.id
    );
    if (duplicateId) {
      setError(`Design ID "${cleanId}" already exists. Please use a unique ID.`);
      return;
    }

    const duplicateNum = existingDesigns.some(
      (d) =>
        d.designNumber.toLowerCase() === cleanNum.toLowerCase() &&
        d.id !== editingDesign?.id
    );
    if (duplicateNum) {
      setError(`Design Number "${cleanNum}" already exists. Please use a unique number.`);
      return;
    }

    const record: AariDesignRecord = {
      id: cleanId,
      designNumber: cleanNum,
      title: cleanTitle,
      description: description.trim() || 'Hand-worked Aari embroidery blouse design.',
      collectionId: selectedCollection.id,
      collectionName: selectedCollection.name,
      availability,
      minimumWorkingDays: Math.round(days),
      basePriceInr: Math.round(price),
      usesCentralColorLibrary: true,
      accentHex: primaryColorHex,
      imageDataUrl,
      addedDate: editingDesign?.addedDate ?? new Date().toISOString().slice(0, 10),
    };

    onSave(record, isNew, editingDesign?.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="absolute inset-0 bg-[#28231F]/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? 'Add New Aari Work Design' : `Edit Design ${editingDesign?.designNumber}`}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.75rem] border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7AD]/75 bg-[#E8DCC8]/40 px-6 py-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#B08D57]">
              Aari Design Catalogue · Demo State
            </p>
            <h2 className="font-editorial text-[26px] font-normal text-[#28231F]">
              {isNew ? 'Add New Aari Design' : `Edit Design No. ${editingDesign.designNumber}`}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                previewMode
                  ? 'border-[#722F43] bg-[#722F43] text-[#F8F5EF]'
                  : 'border-[#B08D57]/60 bg-white text-[#28231F] hover:border-[#722F43]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewMode ? 'Back to Edit' : 'Preview Design'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close design modal"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2.5 text-xs font-medium text-[#9B111E]"
              >
                {error}
              </div>
            )}

            {previewMode ? (
              <div className="mx-auto max-w-md rounded-2xl border border-[#D9C7AD] bg-white p-5 shadow-xs">
                <div className="relative aspect-[4/3.6] w-full overflow-hidden rounded-xl border border-[#D9C7AD] bg-[#E8DCC8]/40">
                  {imageDataUrl ? (
                    <img
                      src={imageDataUrl}
                      alt={`${title} Design ${designNumber}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                      <DesignMonogram designNumber={designNumber || '000'} accentHex={primaryColorHex} />
                      <p className="text-xs text-[#28231F]/60">
                        No photograph uploaded yet — showing atelier monogram preview
                      </p>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-[#F8F5EF]/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#722F43]">
                    Design {designNumber || '—'}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#B08D57]">
                        {selectedCollection.name} · {selectedCollection.rangeLabel}
                      </p>
                      <h3 className="font-editorial mt-1 text-[24px] font-normal text-[#28231F]">
                        {title || 'Untitled Design'}
                      </h3>
                    </div>
                    <StatusBadge status={availability} />
                  </div>

                  <p className="mt-2 text-[14px] leading-relaxed text-[#28231F]/75">
                    {description || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#D9C7AD]/60 pt-3">
                    <span className="font-editorial text-[26px] font-normal text-[#722F43]">
                      ₹{Number(basePriceInr || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-[#28231F]/65">
                      Min. {minimumWorkingDays || 0} working days · {activeColorCount} central shades
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Photograph Upload / Replace */}
                <div className="flex flex-col gap-4 rounded-2xl border border-[#D9C7AD] bg-white p-4 sm:flex-row sm:items-center">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#D9C7AD] bg-[#E8DCC8]/40">
                    {imageDataUrl ? (
                      <img
                        src={imageDataUrl}
                        alt="Design preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <DesignMonogram
                          designNumber={designNumber || '000'}
                          accentHex={primaryColorHex}
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-[#28231F]">Design Photograph</p>
                    <p className="mt-0.5 text-xs text-[#28231F]/65">
                      Upload or replace the blouse photograph (stored in local demo state).
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-3.5 py-1.5 text-xs font-medium text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{imageDataUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {imageDataUrl && (
                        <button
                          type="button"
                          onClick={() => setImageDataUrl(undefined)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D9C7AD] px-3 py-1.5 text-xs text-[#722F43] hover:bg-[#722F43]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Core Fields */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="design-number"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Design Number *
                    </label>
                    <input
                      id="design-number"
                      type="text"
                      value={designNumber}
                      onChange={(e) => setDesignNumber(e.target.value)}
                      placeholder="e.g., 7356 or 012"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="design-id"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Unique Design ID *
                    </label>
                    <input
                      id="design-id"
                      type="text"
                      value={id}
                      onChange={(e) => setId(e.target.value)}
                      placeholder="e.g., diya-design-012"
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 font-mono text-[13px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="design-title"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Design Name *
                    </label>
                    <input
                      id="design-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="design-collection"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Assign Collection
                    </label>
                    <select
                      id="design-collection"
                      value={collectionId}
                      onChange={(e) => setCollectionId(e.target.value)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    >
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.rangeLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="design-availability"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Availability Status
                    </label>
                    <select
                      id="design-availability"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value as DesignAvailability)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    >
                      <option value="Available">Available</option>
                      <option value="Paused">Paused</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="design-price"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Design Price (₹ INR) *
                    </label>
                    <input
                      id="design-price"
                      type="number"
                      min={100}
                      step={50}
                      value={basePriceInr}
                      onChange={(e) => setBasePriceInr(e.target.value)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="design-duration"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Minimum Aari Work Duration (Working Days) *
                    </label>
                    <input
                      id="design-duration"
                      type="number"
                      min={1}
                      max={60}
                      value={minimumWorkingDays}
                      onChange={(e) => setMinimumWorkingDays(e.target.value)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="design-desc"
                      className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                    >
                      Description
                    </label>
                    <textarea
                      id="design-desc"
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Centralized Master Colour Library Notice (no per-design assignment) */}
                <div className="flex items-start gap-3 rounded-2xl border border-[#B08D57]/45 bg-[#E8DCC8]/40 p-4 text-xs text-[#28231F]/85">
                  <Palette className="mt-0.5 h-4 w-4 shrink-0 text-[#722F43]" />
                  <div>
                    <p className="font-semibold text-[#28231F]">
                      Centralized Master Colour Library ({activeColorCount} Active Shades)
                    </p>
                    <p className="mt-0.5 text-[#28231F]/70">
                      Every Aari design automatically inherits all active shades from the central
                      Colour Management library. No per-design colour assignment is required.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-[#D9C7AD]/75 bg-[#E8DCC8]/35 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-[#D9C7AD] bg-white px-5 py-2.5 text-[13px] font-medium text-[#28231F] hover:border-[#B08D57]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#722F43] px-6 py-2.5 text-[13px] font-medium text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isNew ? 'Save New Design' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
