import React, { useState } from 'react';
import { Building2, Edit3, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CompanyNeed, CompanyOffer, CompanyProfile } from '../types/dealflow';
import {
  EditableNeedInput,
  EditableOfferInput,
  EditingListingTarget,
  EditListingModal,
} from './EditListingModal';
import { IntakeSavePayload, StructuredIntakePanel } from './StructuredIntakePanel';

interface CompanyProfileViewProps {
  activeCompany: CompanyProfile;
  onSaveIntake: (payload: IntakeSavePayload) => Promise<void>;
  onUpdateNeed: (need: CompanyNeed, updated: EditableNeedInput) => Promise<void>;
  onUpdateOffer: (offer: CompanyOffer, updated: EditableOfferInput) => Promise<void>;
  onDeleteNeed: (need: CompanyNeed) => Promise<void>;
  onDeleteOffer: (offer: CompanyOffer) => Promise<void>;
  onCreateCompany: (input: {
    name: string;
    industry: string;
    city: string;
    state: string;
    employees: number;
    yearsActive: number;
    certifications: string[];
    contactSummary: string;
  }) => Promise<void>;
  onUpdateCompany: (
    companyId: string,
    input: {
      name: string;
      industry: string;
      city: string;
      state: string;
      employees: number;
      yearsActive: number;
      certifications: string[];
      contactSummary: string;
    }
  ) => Promise<void>;
}

export const CompanyProfileView: React.FC<CompanyProfileViewProps> = ({
  activeCompany,
  onSaveIntake,
  onUpdateNeed,
  onUpdateOffer,
  onDeleteNeed,
  onDeleteOffer,
  onCreateCompany,
  onUpdateCompany,
}) => {
  const [intakeKind, setIntakeKind] = useState<'need' | 'offer' | null>(null);
  const [editingListing, setEditingListing] = useState<EditingListingTarget | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [submittingCompany, setSubmittingCompany] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Food processing');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [employees, setEmployees] = useState('25');
  const [yearsActive, setYearsActive] = useState('5');
  const [certs, setCerts] = useState('FSSAI');
  const [contactSummary, setContactSummary] = useState('');

  const openCreateModal = () => {
    setFormError(null);
    setName('');
    setIndustry('Food processing');
    setCity('');
    setStateName('Madhya Pradesh');
    setEmployees('25');
    setYearsActive('5');
    setCerts('FSSAI');
    setContactSummary('');
    setModalMode('create');
  };

  const openEditModal = () => {
    setFormError(null);
    setName(activeCompany.name);
    setIndustry(activeCompany.industry);
    setCity(activeCompany.city);
    setStateName(activeCompany.state);
    setEmployees(String(activeCompany.employees));
    setYearsActive(String(activeCompany.yearsActive));
    setCerts(activeCompany.certifications.join(', '));
    setContactSummary(activeCompany.contactSummary);
    setModalMode('edit');
  };

  const handleCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim() || !stateName.trim()) {
      setFormError('Company name, city, and state are required.');
      return;
    }
    setFormError(null);
    setSubmittingCompany(true);
    try {
      const payload = {
        name: name.trim(),
        industry: industry.trim() || 'Manufacturing',
        city: city.trim(),
        state: stateName.trim(),
        employees: Number(employees) || 10,
        yearsActive: Number(yearsActive) || 1,
        certifications: certs
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        contactSummary:
          contactSummary.trim() ||
          `Business Desk · ${city.trim()}, ${stateName.trim()}`,
      };
      if (modalMode === 'create') {
        await onCreateCompany(payload);
      } else if (modalMode === 'edit') {
        await onUpdateCompany(activeCompany.id, payload);
      }
      setModalMode(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save company.');
    } finally {
      setSubmittingCompany(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Company Profile
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Manage commercial specifications, certifications, needs, and spare capabilities for{' '}
            {activeCompany.name}.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {activeCompany.source === 'firestore' && (
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            Register New Company
          </button>
        </div>
      </div>

      {/* Company Overview Ledger */}
      <section className="bg-white border border-[#CBD5E1] rounded-xl p-6 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Company Name</p>
            <p className="text-base font-semibold text-[#0F172A] mt-1">{activeCompany.name}</p>
            <p className="text-xs text-[#475569] mt-0.5">{activeCompany.industry}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64748B]">Location</p>
            <p className="text-base font-semibold text-[#0F172A] mt-1">
              {activeCompany.city}, {activeCompany.state}
            </p>
            <p className="text-xs text-[#475569] mt-0.5">{activeCompany.contactSummary}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64748B]">Scale &amp; Track Record</p>
            <p className="text-base font-semibold text-[#0F172A] tabular-nums mt-1">
              {activeCompany.employees} employees
            </p>
            <p className="text-xs text-[#475569] tabular-nums mt-0.5">
              {activeCompany.yearsActive} years active
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64748B]">Active Certifications</p>
            <p className="text-base font-semibold text-[#0F172A] mt-1">
              {activeCompany.certifications.length > 0
                ? activeCompany.certifications.join(' · ')
                : 'None listed'}
            </p>
            <p className="text-xs text-[#475569] mt-0.5">
              {activeCompany.source === 'firestore' ? 'Saved in Firestore' : 'Starter demo profile'}
            </p>
          </div>
        </div>
      </section>

      {/* Inline AI Intake when triggered */}
      {intakeKind && (
        <StructuredIntakePanel
          companyName={activeCompany.name}
          defaultKind={intakeKind}
          onSave={onSaveIntake}
          onClose={() => setIntakeKind(null)}
        />
      )}

      {/* Two-Column Needs & Offers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Needs Column */}
        <section className="bg-[#F3F5F8] border border-[#CBD5E1] rounded-xl overflow-hidden shadow-xs">
          <div className="bg-white px-5 sm:px-6 py-4 border-b border-[#CBD5E1] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                What We Need ({activeCompany.needs.length})
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Requirements used to match qualified suppliers
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIntakeKind('need')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Need
            </button>
          </div>

          {activeCompany.needs.length === 0 ? (
            <div className="p-8 text-center bg-white">
              <p className="text-sm font-medium text-[#0F172A]">No requirements listed yet</p>
              <p className="text-xs text-[#64748B] mt-1">
                Click &quot;Add Need&quot; to extract a requirement from plain text.
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {activeCompany.needs.map((need) => {
                const isConfirming = confirmDeleteId === need.id;
                const isDeleting = deletingId === need.id;
                return (
                  <div key={need.id} className="p-4 sm:p-5 space-y-2 bg-white border border-[#CBD5E1] rounded-xl shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0F172A]">{need.title}</h3>
                        <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                          {need.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={async () => {
                                setDeletingId(need.id);
                                try {
                                  await onDeleteNeed(need);
                                } finally {
                                  setDeletingId(null);
                                  setConfirmDeleteId(null);
                                }
                              }}
                              className="px-2 py-1 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingListing({ kind: 'need', item: need })}
                              aria-label={`Edit need ${need.title}`}
                              title="Edit requirement"
                              className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded-md hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(need.id)}
                              aria-label={`Delete need ${need.title}`}
                              title="Delete requirement"
                              className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#64748B] tabular-nums-mono pt-1">
                      {need.quantityText || 'Flexible qty'}
                      {need.budgetMin != null && need.budgetMax != null
                        ? ` · ₹${need.budgetMin}–₹${need.budgetMax} ${need.budgetUnit || ''}`
                        : ''}
                      {need.deliveryRegion ? ` · Deliver to ${need.deliveryRegion}` : ''}
                      {need.requiredCertifications.length > 0
                        ? ` · Requires ${need.requiredCertifications.join(', ')}`
                        : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Offers Column */}
        <section className="bg-[#F3F5F8] border border-[#CBD5E1] rounded-xl overflow-hidden shadow-xs">
          <div className="bg-white px-5 sm:px-6 py-4 border-b border-[#CBD5E1] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                What We Offer ({activeCompany.offers.length})
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Capabilities &amp; spare capacity matched against active buyers
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIntakeKind('offer')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Offer
            </button>
          </div>

          {activeCompany.offers.length === 0 ? (
            <div className="p-8 text-center bg-white">
              <p className="text-sm font-medium text-[#0F172A]">No offers listed yet</p>
              <p className="text-xs text-[#64748B] mt-1">
                Click &quot;Add Offer&quot; to publish a product, service, or spare capacity.
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {activeCompany.offers.map((offer) => {
                const isConfirming = confirmDeleteId === offer.id;
                const isDeleting = deletingId === offer.id;
                return (
                  <div key={offer.id} className="p-4 sm:p-5 space-y-2 bg-white border border-[#CBD5E1] rounded-xl shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0F172A]">{offer.title}</h3>
                        <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                          {offer.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={async () => {
                                setDeletingId(offer.id);
                                try {
                                  await onDeleteOffer(offer);
                                } finally {
                                  setDeletingId(null);
                                  setConfirmDeleteId(null);
                                }
                              }}
                              className="px-2 py-1 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingListing({ kind: 'offer', item: offer })}
                              aria-label={`Edit offer ${offer.title}`}
                              title="Edit offer"
                              className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded-md hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(offer.id)}
                              aria-label={`Delete offer ${offer.title}`}
                              title="Delete offer"
                              className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#64748B] tabular-nums-mono pt-1">
                      {offer.minOrderText ? `MOQ ${offer.minOrderText}` : 'Flexible MOQ'}
                      {offer.priceMin != null && offer.priceMax != null
                        ? ` · ₹${offer.priceMin}–₹${offer.priceMax} ${offer.priceUnit || ''}`
                        : ''}
                      {offer.regionsServed.length > 0
                        ? ` · Serves ${offer.regionsServed.join(', ')}`
                        : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <EditListingModal
        target={editingListing}
        onClose={() => setEditingListing(null)}
        onSaveNeed={onUpdateNeed}
        onSaveOffer={onUpdateOffer}
      />

      {/* Create / Edit Company Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-4 bg-[#0F172A]/40"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col my-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
              <h2 className="text-base font-semibold text-[#0F172A]">
                {modalMode === 'create' ? 'Register New Company Profile' : 'Edit Company Profile'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close company profile dialog"
                className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCompanySubmit} className="flex flex-col flex-1 min-h-0">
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
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Industry *
                    </label>
                    <input
                      type="text"
                      required
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      placeholder="Food processing"
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bhopal"
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Madhya Pradesh"
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Employees
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={employees}
                      onChange={(e) => setEmployees(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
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
                      className="w-full px-3 py-2 text-sm tabular-nums-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Certifications (comma separated)
                  </label>
                  <input
                    type="text"
                    value={certs}
                    onChange={(e) => setCerts(e.target.value)}
                    placeholder="FSSAI, ISO 9001"
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Shared Business Contact (revealed only after accepting a connection)
                  </label>
                  <input
                    type="text"
                    value={contactSummary}
                    onChange={(e) => setContactSummary(e.target.value)}
                    placeholder="Procurement Desk · Industrial Area · trade@company.example"
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCompany}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                >
                  {submittingCompany && <Loader2 className="w-4 h-4 animate-spin" />}
                  {modalMode === 'create' ? 'Create & Switch to Company' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
