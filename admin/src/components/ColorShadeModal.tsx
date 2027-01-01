import { useEffect, useState } from 'react';
import { Eye, Palette, X } from 'lucide-react';
import { COLOR_FAMILIES } from '../data/masterColorLibrary';
import type { ColorFamily, MasterColorShade } from '../types/admin';

interface ColorShadeModalProps {
  open: boolean;
  editingShade: MasterColorShade | null;
  existingShades: MasterColorShade[];
  onClose: () => void;
  onSave: (shade: MasterColorShade, isNew: boolean) => void;
}

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function ColorShadeModal({
  open,
  editingShade,
  existingShades,
  onClose,
  onSave,
}: ColorShadeModalProps) {
  const isNew = !editingShade;

  const [name, setName] = useState('');
  const [hexCode, setHexCode] = useState('#722F43');
  const [family, setFamily] = useState<ColorFamily>('Maroon and Wine');
  const [isActive, setIsActive] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPreviewMode(false);
    setError(null);

    if (editingShade) {
      setName(editingShade.name);
      setHexCode(editingShade.hex_code);
      setFamily(editingShade.family);
      setIsActive(editingShade.is_active);
    } else {
      setName('');
      setHexCode('#722F43');
      setFamily('Maroon and Wine');
      setIsActive(true);
    }
  }, [open, editingShade]);

  if (!open) return null;

  const normalizedHex = hexCode.startsWith('#') ? hexCode.toUpperCase() : `#${hexCode.toUpperCase()}`;
  const validHex = HEX_REGEX.test(normalizedHex);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Please enter a colour shade name (minimum 2 characters).');
      return;
    }
    if (!validHex) {
      setError('Please enter a valid 6-digit HEX code (e.g., #722F43).');
      return;
    }

    const dupName = existingShades.some(
      (s) => s.name.toLowerCase() === cleanName.toLowerCase() && s.id !== editingShade?.id
    );
    if (dupName) {
      setError(`A shade named "${cleanName}" already exists in the master library.`);
      return;
    }

    const now = new Date().toISOString();
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const record: MasterColorShade = {
      id: editingShade?.id ?? `shade-${Date.now()}-${slug}`,
      name: cleanName,
      hex_code: normalizedHex,
      family,
      is_active: isActive,
      created_at: editingShade?.created_at ?? now,
      updated_at: now,
    };

    onSave(record, isNew);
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
        aria-label={isNew ? 'Add New Colour Shade' : `Edit ${editingShade.name}`}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-[1.75rem] border border-[#B08D57]/50 bg-[#F8F5EF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#D9C7AD]/75 bg-[#E8DCC8]/40 px-6 py-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#B08D57]">
              Master Colour Library
            </p>
            <h2 className="font-editorial text-[26px] font-normal text-[#28231F]">
              {isNew ? 'Add New Shade' : `Edit ${editingShade.name}`}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                previewMode
                  ? 'border-[#722F43] bg-[#722F43] text-[#F8F5EF]'
                  : 'border-[#B08D57]/60 bg-white text-[#28231F] hover:border-[#722F43]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewMode ? 'Edit' : 'Preview'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close colour shade modal"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2.5 text-xs font-medium text-[#9B111E]"
              >
                {error}
              </div>
            )}

            {previewMode ? (
              <div className="mx-auto max-w-xs rounded-2xl border border-[#D9C7AD] bg-white p-5 text-center shadow-xs">
                <div
                  className="mx-auto h-28 w-28 rounded-full border-2 border-[#B08D57] shadow-md"
                  style={{ backgroundColor: validHex ? normalizedHex : '#E8DCC8' }}
                />
                <p className="mt-4 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#B08D57]">
                  {family}
                </p>
                <h3 className="font-editorial mt-1 text-[26px] font-normal text-[#28231F]">
                  {name.trim() || 'Untitled Shade'}
                </h3>
                <p className="mt-1 font-mono text-xs text-[#28231F]/70">{normalizedHex}</p>
                <span
                  className={`mt-3 inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${
                    isActive
                      ? 'bg-[#087A55]/10 text-[#087A55]'
                      : 'bg-[#D9C7AD]/45 text-[#28231F]/65'
                  }`}
                >
                  {isActive ? 'Active in Customer Palette' : 'Inactive (Hidden from Customers)'}
                </span>
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="shade-name"
                    className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                  >
                    Colour Name *
                  </label>
                  <input
                    id="shade-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Kanjivaram Wine"
                    className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="shade-hex"
                    className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                  >
                    Colour Picker &amp; HEX Code *
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      aria-label="Pick colour"
                      value={validHex ? normalizedHex : '#722F43'}
                      onChange={(e) => setHexCode(e.target.value.toUpperCase())}
                      className="h-11 w-14 cursor-pointer rounded-xl border border-[#D9C7AD] bg-white p-1"
                    />
                    <input
                      id="shade-hex"
                      type="text"
                      value={hexCode}
                      onChange={(e) => setHexCode(e.target.value.toUpperCase())}
                      placeholder="#722F43"
                      className="flex-1 rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 font-mono text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="shade-family"
                    className="mb-1 block text-xs font-semibold text-[#28231F]/80"
                  >
                    Colour Family
                  </label>
                  <select
                    id="shade-family"
                    value={family}
                    onChange={(e) => setFamily(e.target.value as ColorFamily)}
                    className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-[14px] text-[#28231F] focus:border-[#B08D57] focus:outline-none"
                  >
                    {COLOR_FAMILIES.map((fam) => (
                      <option key={fam} value={fam}>
                        {fam}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#D9C7AD] bg-white px-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#28231F]">Active Status</p>
                    <p className="text-[#28231F]/65">
                      Available across all Aari designs on the customer palette
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#722F43]"
                  />
                </label>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#D9C7AD]/75 bg-[#E8DCC8]/35 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-[#D9C7AD] bg-white px-5 py-2.5 text-[13px] font-medium text-[#28231F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#722F43] px-6 py-2.5 text-[13px] font-medium text-[#F8F5EF] hover:bg-[#5c2435]"
            >
              <Palette className="h-3.5 w-3.5" />
              <span>{isNew ? 'Save New Shade' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
