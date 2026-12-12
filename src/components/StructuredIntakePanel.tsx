import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { extractStructuredIntake } from '../services/aiClient';
import { inferCategoryFromText, normalizeQuantityValue } from '../engine/matcher';
import { CapabilityCategory } from '../types/dealflow';

export interface IntakeSavePayload {
  kind: 'need' | 'offer';
  title: string;
  category: CapabilityCategory;
  description: string;
  quantityText: string;
  quantityValue: number | null;
  quantityUnit: string;
  minOrderText: string;
  minOrderValue: number | null;
  minOrderUnit: string;
  budgetMin: number | null;
  budgetMax: number | null;
  priceUnit: string;
  certifications: string[];
  deliveryRegion: string;
  regionsServed: string[];
}

interface StructuredIntakePanelProps {
  companyName: string;
  defaultKind?: 'need' | 'offer';
  onSave: (payload: IntakeSavePayload) => Promise<void>;
  onClose?: () => void;
  compact?: boolean;
}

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

const DEMO_NEED_PROMPT =
  'We need 20,000 food-grade printed pouches every month, preferably FSSAI-certified suppliers who can deliver in Madhya Pradesh. Our budget is ₹2.50 to ₹4.00 per pouch.';

const DEMO_OFFER_PROMPT =
  'We have spare capacity of 8 tonnes per month on our FSSAI-licensed fried namkeen and snack manufacturing line in Bhopal. Minimum order 500 kg, ₹135 to ₹185 per kg, serving Madhya Pradesh, Maharashtra, and Chhattisgarh.';

export const StructuredIntakePanel: React.FC<StructuredIntakePanelProps> = ({
  companyName,
  defaultKind = 'need',
  onSave,
  onClose,
  compact = false,
}) => {
  const [kind, setKind] = useState<'need' | 'offer'>(defaultKind);
  const [rawText, setRawText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedOnce, setExtractedOnce] = useState(false);

  // Structured review form fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CapabilityCategory>('flexible_packaging');
  const [description, setDescription] = useState('');
  const [quantityText, setQuantityText] = useState('');
  const [quantityValue, setQuantityValue] = useState('');
  const [quantityUnit, setQuantityUnit] = useState('units');
  const [minOrderText, setMinOrderText] = useState('');
  const [minOrderValue, setMinOrderValue] = useState('');
  const [minOrderUnit, setMinOrderUnit] = useState('units');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [priceUnit, setPriceUnit] = useState('INR/unit');
  const [certificationsText, setCertificationsText] = useState('');
  const [deliveryRegion, setDeliveryRegion] = useState('');
  const [regionsServedText, setRegionsServedText] = useState('');

  const handleExtract = async (overrideText?: string, overrideKind?: 'need' | 'offer') => {
    const textToParse = (overrideText ?? rawText).trim();
    const targetKind = overrideKind ?? kind;
    if (textToParse.length < 6) {
      setError('Enter a short plain-language sentence describing your need or offer first.');
      return;
    }
    setError(null);
    setExtracting(true);
    try {
      const parsed = await extractStructuredIntake(textToParse, targetKind);
      setKind(parsed.kind || targetKind);
      setTitle(parsed.title || '');
      setCategory(parsed.category || inferCategoryFromText(textToParse));
      setDescription(parsed.description || textToParse);
      setQuantityText(parsed.quantityText || '');
      setQuantityValue(parsed.quantityValue != null ? String(parsed.quantityValue) : '');
      setQuantityUnit(parsed.quantityUnit || 'units');
      setMinOrderText(parsed.minOrderText || '');
      setMinOrderValue(parsed.minOrderValue != null ? String(parsed.minOrderValue) : '');
      setMinOrderUnit(parsed.minOrderUnit || 'units');
      setBudgetMin(parsed.budgetMin != null ? String(parsed.budgetMin) : '');
      setBudgetMax(parsed.budgetMax != null ? String(parsed.budgetMax) : '');
      setPriceUnit(parsed.priceUnit || 'INR/unit');
      setCertificationsText((parsed.certifications || []).join(', '));
      setDeliveryRegion(parsed.deliveryRegion || '');
      setRegionsServedText((parsed.regionsServed || []).join(', '));
      setExtractedOnce(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract structured fields.');
    } finally {
      setExtracting(false);
    }
  };

  const handleLoadPreset = (presetKind: 'need' | 'offer') => {
    const presetText = presetKind === 'need' ? DEMO_NEED_PROMPT : DEMO_OFFER_PROMPT;
    setKind(presetKind);
    setRawText(presetText);
    void handleExtract(presetText, presetKind);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter or extract a title before saving.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const parsedQty = quantityValue.trim()
        ? Number(quantityValue)
        : normalizeQuantityValue(undefined, quantityUnit, quantityText)?.value ?? null;
      const parsedMoq = minOrderValue.trim()
        ? Number(minOrderValue)
        : normalizeQuantityValue(undefined, minOrderUnit, minOrderText)?.value ?? null;

      await onSave({
        kind,
        title: title.trim(),
        category,
        description: description.trim() || rawText.trim() || title.trim(),
        quantityText: quantityText.trim(),
        quantityValue: parsedQty && !Number.isNaN(parsedQty) ? parsedQty : null,
        quantityUnit: quantityUnit.trim() || 'units',
        minOrderText: minOrderText.trim(),
        minOrderValue: parsedMoq && !Number.isNaN(parsedMoq) ? parsedMoq : null,
        minOrderUnit: minOrderUnit.trim() || 'units',
        budgetMin: budgetMin.trim() ? Number(budgetMin) : null,
        budgetMax: budgetMax.trim() ? Number(budgetMax) : null,
        priceUnit: priceUnit.trim() || 'INR/unit',
        certifications: certificationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        deliveryRegion: deliveryRegion.trim(),
        regionsServed: regionsServedText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });

      // Reset inputs on inline panel
      setRawText('');
      setTitle('');
      setDescription('');
      setQuantityText('');
      setQuantityValue('');
      setMinOrderText('');
      setMinOrderValue('');
      setBudgetMin('');
      setBudgetMax('');
      setCertificationsText('');
      setDeliveryRegion('');
      setRegionsServedText('');
      setExtractedOnce(false);
      if (onClose) onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#CBD5E1] rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 sm:px-6 py-4 border-b border-[#CBD5E1] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Plain-Language Structured Intake
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Describe a requirement or spare capability for {companyName} — Gemini extracts commercial fields for you to verify.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close intake modal"
            className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex items-center p-1 bg-[#F1F5F9] rounded-lg">
              <button
                type="button"
                onClick={() => setKind('need')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  kind === 'need'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Business Need (Buying)
              </button>
              <button
                type="button"
                onClick={() => setKind('offer')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  kind === 'offer'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Business Offer (Selling)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#64748B]">Demo examples:</span>
            <button
              type="button"
              disabled={extracting}
              onClick={() => handleLoadPreset('need')}
              className="text-[#1D4ED8] hover:underline font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              Sharma Foods pouch need
            </button>
            <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
            <button
              type="button"
              disabled={extracting}
              onClick={() => handleLoadPreset('offer')}
              className="text-[#1D4ED8] hover:underline font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              Spare namkeen capacity
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={compact ? 2 : 3}
            placeholder={
              kind === 'need'
                ? 'e.g., Need 20,000 food-grade printed pouches per month, FSSAI-certified, delivered in Madhya Pradesh, budget ₹2.50 to ₹4 per pouch.'
                : 'e.g., Spare capacity of 8 tonnes/month on fried snack line in Bhopal, MOQ 500 kg, serving MP, Maharashtra, and Chhattisgarh.'
            }
            className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8] placeholder:text-[#94A3B8]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleExtract()}
              disabled={extracting || !rawText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {extracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Extracting fields...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Extract Structured Fields
                </>
              )}
            </button>

            {!extractedOnce && (
              <button
                type="button"
                onClick={() => setExtractedOnce(true)}
                className="text-xs font-medium text-[#475569] hover:text-[#0F172A] underline cursor-pointer"
              >
                Or enter structured fields manually
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
            {error}
          </div>
        )}

        {extractedOnce && (
          <form onSubmit={handleSubmit} className="pt-5 border-t border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#0F172A]">
                Review &amp; Confirm Extracted {kind === 'need' ? 'Requirement' : 'Capability'}
              </p>
              <span className="text-xs text-[#64748B]">Verify all hard-constraint fields before saving</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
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
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {kind === 'need' ? (
                <>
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
                        if (e.target.value) setQuantityText(`${Number(e.target.value).toLocaleString('en-IN')} ${quantityUnit}`);
                      }}
                      placeholder="20000"
                      className="w-full px-3 py-2 text-sm tabular-nums-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Unit
                    </label>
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
                      Delivery State / Region (Hard Gate)
                    </label>
                    <input
                      type="text"
                      value={deliveryRegion}
                      onChange={(e) => setDeliveryRegion(e.target.value)}
                      placeholder="Madhya Pradesh"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </>
              ) : (
                <>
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
                        if (e.target.value) setMinOrderText(`${Number(e.target.value).toLocaleString('en-IN')} ${minOrderUnit}`);
                      }}
                      placeholder="500"
                      className="w-full px-3 py-2 text-sm tabular-nums-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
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
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Regions Served (comma separated)
                    </label>
                    <input
                      type="text"
                      value={regionsServedText}
                      onChange={(e) => setRegionsServedText(e.target.value)}
                      placeholder="Madhya Pradesh, Maharashtra"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Min {kind === 'need' ? 'Budget' : 'Price'} (INR)
                </label>
                <input
                  type="number"
                  step="any"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                  placeholder="2.5"
                  className="w-full px-3 py-2 text-sm tabular-nums-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Max {kind === 'need' ? 'Budget' : 'Price'} (INR)
                </label>
                <input
                  type="number"
                  step="any"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  placeholder="4.0"
                  className="w-full px-3 py-2 text-sm tabular-nums-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Pricing Unit
                </label>
                <input
                  type="text"
                  value={priceUnit}
                  onChange={(e) => setPriceUnit(e.target.value)}
                  placeholder="INR/unit"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  {kind === 'need' ? 'Required Certs (Hard Gate)' : 'Certifications'}
                </label>
                <input
                  type="text"
                  value={certificationsText}
                  onChange={(e) => setCertificationsText(e.target.value)}
                  placeholder="FSSAI, ISO 9001"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setExtractedOnce(false)}
                className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E293B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving to Firestore...
                  </>
                ) : (
                  `Confirm & Save ${kind === 'need' ? 'Requirement' : 'Offer'}`
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
