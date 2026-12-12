import React from 'react';
import { ArrowRight, CheckCircle2, Factory, Info, Send, ShieldCheck, ShoppingBag } from 'lucide-react';
import { MatchingEngineOutput } from '../engine/matcher';
import { CompanyProfile, ConnectionRequestRecord, MatchCandidate } from '../types/dealflow';
import { IntakeSavePayload, StructuredIntakePanel } from './StructuredIntakePanel';

interface DashboardViewProps {
  activeCompany: CompanyProfile;
  totalNetworkCompanies: number;
  matchOutput: MatchingEngineOutput;
  incomingCount: number;
  outgoingCount: number;
  findExistingRequest: (match: MatchCandidate) => ConnectionRequestRecord | undefined;
  onInspectMatch: (match: MatchCandidate) => void;
  onConnectMatch: (match: MatchCandidate) => void;
  onSaveIntake: (payload: IntakeSavePayload) => Promise<void>;
  onNavigate: (view: 'matches' | 'profile' | 'requests', presetTab?: 'all' | 'supplier_for_need' | 'buyer_for_offer' | 'excluded') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeCompany,
  totalNetworkCompanies,
  matchOutput,
  incomingCount,
  outgoingCount,
  findExistingRequest,
  onInspectMatch,
  onConnectMatch,
  onSaveIntake,
  onNavigate,
}) => {
  const topSuppliers = matchOutput.supplierMatches.slice(0, 3);
  const topBuyers = matchOutput.buyerMatches.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Greeting & Active Company Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-[1.75rem] font-bold tracking-tight text-[#0F172A]">
            {activeCompany.name}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {activeCompany.industry} · {activeCompany.city}, {activeCompany.state} ·{' '}
            {activeCompany.employees} employees · {activeCompany.yearsActive} yrs active
            {activeCompany.certifications.length > 0
              ? ` · ${activeCompany.certifications.join(', ')}`
              : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('matches', 'all')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          Explore all {matchOutput.qualifiedMatches.length} matches
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 3-Column Flat KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-[#CBD5E1] rounded-xl shadow-xs divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
        <div className="p-5">
          <p className="text-xs font-medium text-[#64748B]">Qualified Matches</p>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums-mono mt-1.5">
            {matchOutput.qualifiedMatches.length}
          </p>
          <p className="text-xs text-[#475569] mt-1">
            {matchOutput.supplierMatches.length} suppliers · {matchOutput.buyerMatches.length} buyers
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#64748B]">Hard-Constraint Accuracy</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <p className="text-3xl font-bold text-[#15803D] tabular-nums-mono">
              {matchOutput.constraintAccuracyPct}%
            </p>
            <ShieldCheck className="w-4 h-4 text-[#15803D]" />
          </div>
          <button
            type="button"
            onClick={() => onNavigate('matches', 'excluded')}
            className="text-xs text-[#1D4ED8] hover:underline mt-1 cursor-pointer"
          >
            {matchOutput.excludedMatches.length} non-compliant excluded
          </button>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#64748B]">Connection Requests</p>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums-mono mt-1.5">
            {incomingCount + outgoingCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="text-xs text-[#475569] hover:text-[#1D4ED8] mt-1 cursor-pointer"
          >
            {incomingCount} incoming · {outgoingCount} sent
          </button>
        </div>
      </div>

      {/* Quick Plain-Language Intake */}
      <StructuredIntakePanel
        companyName={activeCompany.name}
        onSave={onSaveIntake}
        compact
      />

      {/* Two-Sided Recommended Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Forward: Suppliers for Needs */}
        <section className="bg-[#F3F5F8] border border-[#CBD5E1] border-t-4 border-t-[#1D4ED8] rounded-xl flex flex-col overflow-hidden shadow-xs">
          <div className="bg-[#EFF6FF] px-5 sm:px-6 py-4 border-b border-[#BFDBFE] flex items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                <Factory className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Matched Sellers
                </h2>
                <p className="text-xs text-[#334155] mt-0.5">
                  Ranked by capability fit after enforcing certifications, region, and MOQ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('matches', 'supplier_for_need')}
              className="px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-white border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all ({matchOutput.supplierMatches.length})
            </button>
          </div>

          {topSuppliers.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center bg-white">
              <p className="text-sm font-medium text-[#0F172A]">No supplier matches yet</p>
              <p className="text-xs text-[#64748B] mt-1 max-w-sm">
                Add a business requirement above to find verified suppliers across the 100-company network.
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3.5 flex-1">
              {topSuppliers.map((match) => {
                const req = findExistingRequest(match);
                return (
                  <div
                    key={match.id}
                    className="p-4 sm:p-5 space-y-3 bg-white border border-[#CBD5E1] rounded-xl shadow-xs hover:border-[#94A3B8] hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0F172A] truncate">
                          {match.counterparty.name}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {match.counterparty.industry} · {match.counterparty.city},{' '}
                          {match.counterparty.state}
                          {match.counterparty.certifications.length > 0
                            ? ` · ${match.counterparty.certifications.join(', ')}`
                            : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base font-bold text-[#15803D] tabular-nums-mono">
                          {match.score}%
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#334155] leading-relaxed">{match.headlineReason}</p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
                      <span className="text-xs font-medium text-[#15803D] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        All {match.hardConstraints.length} hard gates passed
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectMatch(match)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] border border-[#94A3B8] rounded-lg shadow-2xs hover:bg-[#E2E8F0] hover:border-[#64748B] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5 text-[#475569]" />
                          Why it matches
                        </button>
                        {req ? (
                          <span className="px-3 py-1.5 text-xs font-semibold text-[#475569] bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg capitalize">
                            {req.status}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onConnectMatch(match)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] border border-[#1D4ED8] rounded-lg shadow-xs hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Connect
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reverse: Buyers for Offers */}
        <section className="bg-[#F3F5F8] border border-[#CBD5E1] border-t-4 border-t-[#15803D] rounded-xl flex flex-col overflow-hidden shadow-xs">
          <div className="bg-[#ECFDF5] px-5 sm:px-6 py-4 border-b border-[#A7F3D0] flex items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#15803D] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Matched Buyers
                </h2>
                <p className="text-xs text-[#334155] mt-0.5">
                  Reverse matches where another business needs what you offer
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('matches', 'buyer_for_offer')}
              className="px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-white border border-[#A7F3D0] rounded-lg hover:bg-[#D1FAE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all ({matchOutput.buyerMatches.length})
            </button>
          </div>

          {topBuyers.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center bg-white">
              <p className="text-sm font-medium text-[#0F172A]">No buyer opportunities yet</p>
              <p className="text-xs text-[#64748B] mt-1 max-w-sm">
                Add a business offer or spare capacity above so DealFlow can match active buyers to your capabilities.
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3.5 flex-1">
              {topBuyers.map((match) => {
                const req = findExistingRequest(match);
                return (
                  <div
                    key={match.id}
                    className="p-4 sm:p-5 space-y-3 bg-white border border-[#CBD5E1] rounded-xl shadow-xs hover:border-[#94A3B8] hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0F172A] truncate">
                          {match.counterparty.name}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {match.counterparty.industry} · {match.counterparty.city},{' '}
                          {match.counterparty.state} · Needs {match.need.quantityText || 'supply'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base font-bold text-[#15803D] tabular-nums-mono">
                          {match.score}%
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#334155] leading-relaxed">{match.headlineReason}</p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
                      <span className="text-xs font-medium text-[#15803D] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Capacity &amp; compliance verified
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectMatch(match)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] border border-[#94A3B8] rounded-lg shadow-2xs hover:bg-[#E2E8F0] hover:border-[#64748B] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5 text-[#475569]" />
                          Why it matches
                        </button>
                        {req ? (
                          <span className="px-3 py-1.5 text-xs font-semibold text-[#475569] bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg capitalize">
                            {req.status}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onConnectMatch(match)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] border border-[#1D4ED8] rounded-lg shadow-xs hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Connect
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
