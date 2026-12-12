import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { IntakeSavePayload, StructuredIntakePanel } from './StructuredIntakePanel';

export interface OnboardingCompanyInput {
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  contactSummary: string;
}

interface OnboardingWizardModalProps {
  open: boolean;
  userDisplayName: string | null;
  userEmail: string | null;
  onCreateCompany: (input: OnboardingCompanyInput) => Promise<string>;
  onSaveFirstListing: (
    payload: IntakeSavePayload,
    companyId: string,
    companyState: string
  ) => Promise<void>;
  onComplete: (goToMatches: boolean) => void;
  onSkip: () => void;
}

const INDUSTRY_SUGGESTIONS = [
  'Food processing',
  'Packaging',
  'D2C Food Brand',
  'Logistics & Freight',
  'Industrial Solar EPC',
  'FMCG Distribution',
  'Spices & Ingredients',
  'Corrugated Cartons',
  'Cold Chain Logistics',
  'Manufacturing',
];

const STATE_SUGGESTIONS = [
  'Madhya Pradesh',
  'Maharashtra',
  'Gujarat',
  'Rajasthan',
  'Chhattisgarh',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Delhi',
  'Haryana',
  'West Bengal',
];

export const OnboardingWizardModal: React.FC<OnboardingWizardModalProps> = ({
  open,
  userDisplayName,
  userEmail,
  onCreateCompany,
  onSaveFirstListing,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [createdCompany, setCreatedCompany] = useState<{
    id: string;
    name: string;
    state: string;
  } | null>(null);

  // Step 1 form state
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Food processing');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [employees, setEmployees] = useState('25');
  const [yearsActive, setYearsActive] = useState('4');
  const [certs, setCerts] = useState('FSSAI');
  const [contactSummary, setContactSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const firstName = userDisplayName?.trim().split(/\s+/)[0] || '';

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !industry.trim() || !city.trim() || !stateName.trim()) {
      setError('Company name, industry, city, and state are required.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const cleanedName = name.trim();
      const cleanedCity = city.trim();
      const cleanedState = stateName.trim();
      const companyId = await onCreateCompany({
        name: cleanedName,
        industry: industry.trim(),
        city: cleanedCity,
        state: cleanedState,
        employees: Math.max(1, Number(employees) || 10),
        yearsActive: Math.max(0, Number(yearsActive) || 1),
        certifications: certs
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        contactSummary:
          contactSummary.trim() ||
          `Business Desk · ${cleanedCity}, ${cleanedState}${userEmail ? ` · ${userEmail}` : ''}`,
      });
      setCreatedCompany({ id: companyId, name: cleanedName, state: cleanedState });
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register company. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2Save = async (payload: IntakeSavePayload) => {
    if (!createdCompany) return;
    await onSaveFirstListing(payload, createdCompany.id, createdCompany.state);
    onComplete(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0F172A]/50 backdrop-blur-[2px] p-3 sm:p-4 flex items-center justify-center">
      <div
        className="w-full max-w-2xl max-h-[90dvh] bg-white border border-[#CBD5E1] rounded-2xl overflow-hidden shadow-2xl flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header + Step Indicator */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F0] bg-white shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                {firstName ? `Welcome to DealFlow, ${firstName}` : 'Welcome to DealFlow'}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
                {step === 1
                  ? 'Set up your company profile'
                  : 'Add your first need or offer'}
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                {step === 1
                  ? 'Tell us about your business so hard constraints like state and certifications work automatically.'
                  : 'Describe what you want to buy or sell in plain language to see your first ranked matches.'}
              </p>
            </div>
            <button
              type="button"
              onClick={step === 1 ? onSkip : () => onComplete(false)}
              aria-label="Close onboarding wizard"
              className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2-Step Progress Bar */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div
              className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                step === 1
                  ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                  : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
              }`}
            >
              {step > 1 ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Building2 className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">1. Company Profile</span>
            </div>
            <div
              className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                step === 2
                  ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">2. First Need or Offer</span>
            </div>
          </div>
        </div>

        {/* Step 1: Register Company Form */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="flex flex-col flex-1 min-h-0">
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Central Agro Snacks"
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Industry *
                  </label>
                  <input
                    type="text"
                    required
                    list="dealflow-industry-list"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="Food processing"
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <datalist id="dealflow-industry-list">
                    {INDUSTRY_SUGGESTIONS.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Indore"
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    list="dealflow-state-list"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Madhya Pradesh"
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <datalist id="dealflow-state-list">
                    {STATE_SUGGESTIONS.map((st) => (
                      <option key={st} value={st} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Team Size (Employees)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={employees}
                    onChange={(e) => setEmployees(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums-mono text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Years Active
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={yearsActive}
                    onChange={(e) => setYearsActive(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums-mono text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Certifications Held (comma separated)
                </label>
                <input
                  type="text"
                  value={certs}
                  onChange={(e) => setCerts(e.target.value)}
                  placeholder="FSSAI, ISO 9001"
                  className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Business Contact Summary (shared only when a connection is accepted)
                </label>
                <input
                  type="text"
                  value={contactSummary}
                  onChange={(e) => setContactSummary(e.target.value)}
                  placeholder={`Procurement Desk · ${city || 'City'}, ${stateName || 'State'} · ${userEmail || 'trade@company.example'}`}
                  className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              {error && (
                <div className="px-3.5 py-2.5 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={onSkip}
                className="text-xs font-medium text-[#475569] hover:text-[#0F172A] underline cursor-pointer"
              >
                Skip &amp; explore demo workspace
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating company...
                  </>
                ) : (
                  <>
                    Save &amp; Continue
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Add First Need or Offer via AI Intake */}
        {step === 2 && createdCompany && (
          <div className="flex flex-col flex-1 min-h-0">
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1 bg-[#EEF1F5]">
              <div className="px-4 py-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl flex items-center gap-2.5 text-xs text-[#065F46]">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
                <span>
                  <strong>{createdCompany.name}</strong> is saved to your workspace. Now add one
                  business need or offer to discover qualified matches immediately.
                </span>
              </div>

              <StructuredIntakePanel
                companyName={createdCompany.name}
                defaultKind="need"
                onSave={handleStep2Save}
                compact
              />
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <p className="text-xs text-[#64748B]">
                You can add, edit, or delete needs and offers anytime from Company Profile.
              </p>
              <button
                type="button"
                onClick={() => onComplete(false)}
                className="px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                I&apos;ll add this later · Go to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
