import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { normalizeQuantityValue } from '../engine/matcher';
import { CapabilityCategory, CompanyNeed, CompanyOffer } from '../types/dealflow';

const CATEGORY_OPTIONS: Array<{ value: CapabilityCategory; label: string }> = [
  { value: 'flexible_packaging', label: 'Flexible Packaging & Pouches' },
  { value: 'contract_snack_mfg', label: 'Contract Snack Manufacturing' },
  { value: 'bopp_pet_film', label: 'BOPP & PET Packaging Films' },
  { value: 'freight_logistics', label: 'Freight & Road Logistics' },
  { value: 'fleet_saas', label: 'Fleet Tracking & Route SaaS' },
  { value: 'fmcg_distribution', label: 'FMCG Retail Distribution' },
  { value: 'industrial_solar', label: 'Industrial Rooftop Solar EPC' },
  { value: 'corrugated_cartons', label: 'Corrugated Shipping Cartons' },
  { value: 'cold_chain', label: 'Cold Chain & Reefer Logistics' },
  { value: 'spices_ingredients', label: 'Spices, Masala & Ingredients' },
  { value: 'reseller_channel', label: 'B2B Channel Resellers' },
  { value: 'cobrand_d2c', label: 'D2C Brand Co-Branding' },
  { value: 'other', label: 'Other B2B Capability' },
];

export interface EditableNeedInput {
  title: string;
  category: CapabilityCategory;
  description: string;
  quantityText: string;
  quantityValue: number | null;
  quantityUnit: string;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetUnit: string;
  requiredCertifications: string[];
  deliveryRegion: string;
}

export interface EditableOfferInput {
  title: string;
  category: CapabilityCategory;
  description: string;
  minOrderText: string;
  minOrderValue: number | null;
  minOrderUnit: string;
  capacityValue: number | null;
  capacityUnit: string;
  priceMin: number | null;
  priceMax: number | null;
  priceUnit: string;
  regionsServed: string[];
}

export type EditingListingTarget =
  | { kind: 'need'; item: CompanyNeed }
  | { kind: 'offer'; item: CompanyOffer };

interface EditListingModalProps {
  target: EditingListingTarget | null;
  onClose: () => void;
  onSaveNeed: (need: CompanyNeed, updated: EditableNeedInput) => Promise<void>;
  onSaveOffer: (offer: CompanyOffer, updated: EditableOfferInput) => Promise<void>;
}

export const EditListingModal: React.FC<EditListingModalProps> = ({
  target,
  onClose,
  onSaveNeed,
  onSaveOffer,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CapabilityCategory>('other');
  const [description, setDescription] = useState('');

  // Need fields
  const [quantityValue, setQuantityValue] = useState('');
  const [quantityUnit, setQuantityUnit] = useState('units');
  const [quantityText, setQuantityText] = useState('');
  const [deliveryRegion, setDeliveryRegion] = useState('');
  const [requiredCertsText, setRequiredCertsText] = useState('');

  // Offer fields
  const [minOrderValue, setMinOrderValue] = useState('');
  const [minOrderUnit, setMinOrderUnit] = useState('units');
  const [minOrderText, setMinOrderText] = useState('');
  const [capacityValue, setCapacityValue] = useState('');
  const [capacityUnit, setCapacityUnit] = useState('kg');
  const [regionsServedText, setRegionsServedText] = useState('');

  // Shared pricing fields
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [priceUnit, setPriceUnit] = useState('INR/unit');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setError(null);
    if (target.kind === 'need') {
      const n = target.item;
      setTitle(n.title);
      setCategory(n.category || 'other');
      setDescription(n.description || '');
      setQuantityValue(n.quantityValue != null ? String(n.quantityValue) : '');
      setQuantityUnit(n.quantityUnit || 'units');
      setQuantityText(n.quantityText || '');
      setDeliveryRegion(n.deliveryRegion || '');
      setRequiredCertsText((n.requiredCertifications || []).join(', '));
      setPriceMin(n.budgetMin != null ? String(n.budgetMin) : '');
      setPriceMax(n.budgetMax != null ? String(n.budgetMax) : '');
      setPriceUnit(n.budgetUnit || 'INR/unit');
    } else {
      const o = target.item;
      setTitle(o.title);
      setCategory(o.category || 'other');
      setDescription(o.description || '');
      setMinOrderValue(o.minOrderValue != null ? String(o.minOrderValue) : '');
      setMinOrderUnit(o.minOrderUnit || 'units');
      setMinOrderText(o.minOrderText || '');
      setCapacityValue(o.capacityValue != null ? String(o.capacityValue) : '');
      setCapacityUnit(o.capacityUnit || 'kg');
      setRegionsServedText((o.regionsServed || []).join(', '));
      setPriceMin(o.priceMin != null ? String(o.priceMin) : '');
      setPriceMax(o.priceMax != null ? String(o.priceMax) : '');
      setPriceUnit(o.priceUnit || 'INR/unit');
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [target, onClose]);

  if (!target) return null;

  const isNeed = target.kind === 'need';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const parsedMin = priceMin.trim() ? Number(priceMin) : null;
      const parsedMax = priceMax.trim() ? Number(priceMax) : null;

      if (isNeed) {
        const parsedQty = quantityValue.trim()
          ? Number(quantityValue)
          : normalizeQuantityValue(undefined, quantityUnit, quantityText)?.value ?? null;
        const formattedQtyText =
          quantityText.trim() ||
          (parsedQty && !Number.isNaN(parsedQty)
            ? `${parsedQty.toLocaleString('en-IN')} ${quantityUnit}`
            : '');

        await onSaveNeed(target.item, {
          title: title.trim(),
          category,
          description: description.trim() || title.trim(),
          quantityText: formattedQtyText,
          quantityValue: parsedQty && !Number.isNaN(parsedQty) && parsedQty > 0 ? parsedQty : null,
          quantityUnit: quantityUnit.trim() || 'units',
          budgetMin: parsedMin != null && !Number.isNaN(parsedMin) ? parsedMin : null,
          budgetMax: parsedMax != null && !Number.isNaN(parsedMax) ? parsedMax : null,
          budgetUnit: priceUnit.trim() || 'INR/unit',
          requiredCertifications: requiredCertsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          deliveryRegion: deliveryRegion.trim(),
        });
      } else {
        const parsedMoq = minOrderValue.trim()
          ? Number(minOrderValue)
          : normalizeQuantityValue(undefined, minOrderUnit, minOrderText)?.value ?? null;
        const formattedMoqText =
          minOrderText.trim() ||
          (parsedMoq && !Number.isNaN(parsedMoq)
            ? `${parsedMoq.toLocaleString('en-IN')} ${minOrderUnit}`
            : '');
        const parsedCap = capacityValue.trim() ? Number(capacityValue) : null;

        await onSaveOffer(target.item, {
          title: title.trim(),
          category,
          description: description.trim() || title.trim(),
          minOrderText: formattedMoqText,
          minOrderValue: parsedMoq && !Number.isNaN(parsedMoq) && parsedMoq > 0 ? parsedMoq : null,
          minOrderUnit: minOrderUnit.trim() || 'units',
          capacityValue: parsedCap && !Number.isNaN(parsedCap) && parsedCap > 0 ? parsedCap : null,
          capacityUnit: capacityUnit.trim() || 'kg',
          priceMin: parsedMin != null && !Number.isNaN(parsedMin) ? parsedMin : null,
          priceMax: parsedMax != null && !Number.isNaN(parsedMax) ? parsedMax : null,
          priceUnit: priceUnit.trim() || 'INR/unit',
          regionsServed: regionsServedText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-4 bg-[#0F172A]/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col my-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {isNeed ? 'Edit Business Requirement' : 'Edit Business Offer'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Changes immediately recalculate hard constraints and two-sided matches.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit listing modal"
            className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Matching Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CapabilityCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Commercial Specification
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {isNeed ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Quantity (Numeric)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={quantityValue}
                      onChange={(e) => {
                        setQuantityValue(e.target.value);
                        if (e.target.value) {
                          setQuantityText(
                            `${Number(e.target.value).toLocaleString('en-IN')} ${quantityUnit}`
                          );
                        } else {
                          setQuantityText('');
                        }
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">Unit</label>
                    <select
                      value={quantityUnit}
                      onChange={(e) => setQuantityUnit(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="units">units</option>
                      <option value="kg">kg</option>
                      <option value="kW">kW</option>
                      <option value="vehicles">vehicles</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Delivery State / Region
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={deliveryRegion}
                      onChange={(e) => setDeliveryRegion(e.target.value)}
                      placeholder="Madhya Pradesh"
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Required Certifications (comma separated — Hard Gate)
                  </label>
                  <input
                    type="text"
                    value={requiredCertsText}
                    onChange={(e) => setRequiredCertsText(e.target.value)}
                    placeholder="FSSAI, ISO 9001"
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Minimum Order Qty (MOQ)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={minOrderValue}
                      onChange={(e) => {
                        setMinOrderValue(e.target.value);
                        if (e.target.value) {
                          setMinOrderText(
                            `${Number(e.target.value).toLocaleString('en-IN')} ${minOrderUnit}`
                          );
                        } else {
                          setMinOrderText('');
                        }
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      MOQ Unit
                    </label>
                    <select
                      value={minOrderUnit}
                      onChange={(e) => setMinOrderUnit(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="units">units</option>
                      <option value="kg">kg</option>
                      <option value="kW">kW</option>
                      <option value="vehicles">vehicles</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Monthly Capacity Ceiling (Optional)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={capacityValue}
                      onChange={(e) => setCapacityValue(e.target.value)}
                      placeholder="8000"
                      className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Capacity Unit
                    </label>
                    <select
                      value={capacityUnit}
                      onChange={(e) => setCapacityUnit(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="kg">kg</option>
                      <option value="units">units</option>
                      <option value="kW">kW</option>
                      <option value="vehicles">vehicles</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Regions Served (comma separated — Hard Gate)
                  </label>
                  <input
                    type="text"
                    value={regionsServedText}
                    onChange={(e) => setRegionsServedText(e.target.value)}
                    placeholder="Madhya Pradesh, Maharashtra, Chhattisgarh"
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Min {isNeed ? 'Budget' : 'Price'} (INR)
                </label>
                <input
                  type="number"
                  step="any"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Max {isNeed ? 'Budget' : 'Price'} (INR)
                </label>
                <input
                  type="number"
                  step="any"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Pricing Unit
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={priceUnit}
                  onChange={(e) => setPriceUnit(e.target.value)}
                  placeholder="INR/unit"
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
