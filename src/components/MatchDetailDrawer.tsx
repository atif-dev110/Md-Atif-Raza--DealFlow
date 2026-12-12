import React from 'react';
import { ArrowRight, CheckCircle2, Send, ShieldAlert, X, XCircle } from 'lucide-react';
import { ConnectionRequestRecord, MatchCandidate } from '../types/dealflow';

interface MatchDetailDrawerProps {
  match: MatchCandidate | null;
  existingRequest?: ConnectionRequestRecord;
  onClose: () => void;
  onConnect: (match: MatchCandidate) => void;
}

export const MatchDetailDrawer: React.FC<MatchDetailDrawerProps> = ({
  match,
  existingRequest,
  onClose,
  onConnect,
}) => {
  if (!match) return null;

  const { counterparty, need, offer, qualified, score, hardConstraints, scoreBreakdown } = match;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/30" onClick={onClose}>
      <div
        className="w-full max-w-2xl h-[100dvh] max-h-[100dvh] bg-white border-l border-[#E2E8F0] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F0] flex items-start justify-between gap-3 sm:gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#475569]">
              {match.direction === 'supplier_for_need'
                ? 'Supplier Match for Your Requirement'
                : 'Buyer Opportunity for Your Capability'}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1 break-words">
              {counterparty.name}
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              {counterparty.industry} · {counterparty.city}, {counterparty.state} ·{' '}
              {counterparty.employees} employees · {counterparty.yearsActive} yrs active
              {counterparty.certifications.length > 0
                ? ` · ${counterparty.certifications.join(', ')}`
                : ''}
            </p>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="text-right">
              {qualified ? (
                <>
                  <p className="text-xl sm:text-2xl font-bold text-[#15803D] tabular-nums-mono">{score}%</p>
                  <p className="text-xs text-[#64748B]">Match score</p>
                </>
              ) : (
                <>
                  <p className="text-base sm:text-lg font-bold text-[#B91C1C]">Excluded</p>
                  <p className="text-xs text-[#64748B]">Hard gate failed</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close match details"
              className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#EEF1F5] px-4 sm:px-6 py-5 sm:py-6 space-y-6">
          {/* Matched pair comparison */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">Matched Requirement &amp; Capability</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 bg-white border border-[#CBD5E1] rounded-xl shadow-xs divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
              <div className="p-4 space-y-1.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Need ({match.direction === 'supplier_for_need' ? match.activeCompany.name : counterparty.name})
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">{need.title}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{need.description}</p>
                <p className="text-xs text-[#64748B] pt-1 tabular-nums-mono">
                  {need.quantityText || 'Flexible qty'}
                  {need.budgetMin != null && need.budgetMax != null
                    ? ` · ₹${need.budgetMin}–₹${need.budgetMax} ${need.budgetUnit || ''}`
                    : ''}
                  {need.deliveryRegion ? ` · ${need.deliveryRegion}` : ''}
                </p>
              </div>
              <div className="p-4 space-y-1.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Offer ({match.direction === 'supplier_for_need' ? counterparty.name : match.activeCompany.name})
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">{offer.title}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{offer.description}</p>
                <p className="text-xs text-[#64748B] pt-1 tabular-nums-mono">
                  {offer.minOrderText ? `MOQ ${offer.minOrderText}` : 'Flexible MOQ'}
                  {offer.priceMin != null && offer.priceMax != null
                    ? ` · ₹${offer.priceMin}–₹${offer.priceMax} ${offer.priceUnit || ''}`
                    : ''}
                  {offer.regionsServed.length > 0 ? ` · ${offer.regionsServed.join(', ')}` : ''}
                </p>
              </div>
            </div>
          </section>

          {/* Step A: Hard Constraint Gates */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Step 1 · Hard-Constraint Gate Audit
              </h3>
              <span className={`text-xs font-medium ${qualified ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                {qualified
                  ? `All ${hardConstraints.length} gates passed`
                  : `${match.failedHardConstraints.length} hard constraint${match.failedHardConstraints.length > 1 ? 's' : ''} failed`}
              </span>
            </div>

            <div className="bg-white border border-[#CBD5E1] rounded-xl shadow-xs overflow-x-auto">
              <table className="w-full min-w-[460px] text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-medium text-[#475569]">
                    <th className="py-2.5 px-4">Constraint</th>
                    <th className="py-2.5 px-4">Required</th>
                    <th className="py-2.5 px-4">Actual</th>
                    <th className="py-2.5 px-4 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs">
                  {hardConstraints.map((hc) => (
                    <tr key={hc.name} className="align-top">
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{hc.name}</td>
                      <td className="py-3 px-4 text-[#475569]">{hc.requiredText}</td>
                      <td className="py-3 px-4 text-[#475569]">{hc.actualText}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {hc.passed ? (
                          <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Pass
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-[#B91C1C]">
                            <XCircle className="w-3.5 h-3.5" />
                            Excluded
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Step B: 100-Point Scoring Breakdown */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Step 2 · Inspectable 100-Point Rubric
              </h3>
              <span className="text-xs text-[#64748B] tabular-nums-mono">
                {qualified ? `${score} / 100 pts` : 'Not scored (excluded at Step 1)'}
              </span>
            </div>

            <div className="bg-white border border-[#CBD5E1] rounded-xl shadow-xs divide-y divide-[#E2E8F0]">
              {scoreBreakdown.map((factor) => {
                const pct = Math.round((factor.earned / factor.max) * 100);
                return (
                  <div key={factor.key} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm font-medium text-[#0F172A]">{factor.label}</span>
                      <span className="text-xs font-semibold text-[#0F172A] tabular-nums-mono">
                        {factor.earned} / {factor.max}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          factor.earned === 0 ? 'bg-[#B91C1C]' : 'bg-[#1D4ED8]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#475569]">{factor.detail}</p>
                  </div>
                );
              })}

              {match.isMutual && (
                <div className="p-4 bg-[#EFF6FF] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#1D4ED8]">
                      Step 3 · Two-Way Mutual Fit Bonus
                    </span>
                    <span className="text-xs font-semibold text-[#1D4ED8] tabular-nums-mono">
                      +{match.mutualBonus} pts
                    </span>
                  </div>
                  <p className="text-xs text-[#1E40AF]">{match.mutualSummary}</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="px-4 sm:px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {!qualified ? (
            <div className="flex items-center gap-2 text-xs text-[#B91C1C]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Hard constraints excluded this match to preserve 100% commercial qualification accuracy.
              </span>
            </div>
          ) : existingRequest ? (
            <div className="flex items-center justify-between w-full gap-4">
              <p className="text-xs text-[#475569]">
                Connection request status:{' '}
                <span className="font-semibold text-[#0F172A] capitalize">
                  {existingRequest.status}
                </span>
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs text-[#475569]">
                Draft a tailored introduction citing these exact match reasons.
              </p>
              <button
                type="button"
                onClick={() => onConnect(match)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Draft Connection Request
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
