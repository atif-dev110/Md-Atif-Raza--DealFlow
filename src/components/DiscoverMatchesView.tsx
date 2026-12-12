import React, { useMemo } from 'react';
import { CheckCircle2, Info, RotateCcw, Search, Send, SlidersHorizontal, XCircle } from 'lucide-react';
import { MatchingEngineOutput } from '../engine/matcher';
import {
  CompanyProfile,
  ConnectionRequestRecord,
  MatchCandidate,
  MatchFilterState,
} from '../types/dealflow';

interface DiscoverMatchesViewProps {
  activeCompany: CompanyProfile;
  matchOutput: MatchingEngineOutput;
  filters: MatchFilterState;
  onChangeFilters: (next: MatchFilterState) => void;
  findExistingRequest: (match: MatchCandidate) => ConnectionRequestRecord | undefined;
  onInspectMatch: (match: MatchCandidate) => void;
  onConnectMatch: (match: MatchCandidate) => void;
}

export const DiscoverMatchesView: React.FC<DiscoverMatchesViewProps> = ({
  activeCompany,
  matchOutput,
  filters,
  onChangeFilters,
  findExistingRequest,
  onInspectMatch,
  onConnectMatch,
}) => {
  const sourceList = useMemo(() => {
    if (filters.tab === 'supplier_for_need') return matchOutput.supplierMatches;
    if (filters.tab === 'buyer_for_offer') return matchOutput.buyerMatches;
    if (filters.tab === 'excluded') return matchOutput.excludedMatches;
    return matchOutput.qualifiedMatches;
  }, [filters.tab, matchOutput]);

  const filterOptions = useMemo(() => {
    const all = [...matchOutput.qualifiedMatches, ...matchOutput.excludedMatches];
    const industries = Array.from(new Set(all.map((m) => m.counterparty.industry))).sort();
    const regions = Array.from(new Set(all.map((m) => m.counterparty.state))).sort();
    const certs = Array.from(
      new Set(all.flatMap((m) => m.counterparty.certifications))
    ).sort();
    return { industries, regions, certs };
  }, [matchOutput]);

  const filteredMatches = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const maxBudgetNum = filters.maxBudgetPerUnit.trim()
      ? Number(filters.maxBudgetPerUnit)
      : null;

    return sourceList.filter((m) => {
      if (q) {
        const hay = `${m.counterparty.name} ${m.counterparty.industry} ${m.counterparty.city} ${m.counterparty.state} ${m.need.title} ${m.offer.title} ${m.headlineReason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.industry && m.counterparty.industry !== filters.industry) return false;
      if (filters.region && m.counterparty.state !== filters.region) return false;
      if (
        filters.certification &&
        !m.counterparty.certifications.some(
          (c) => c.toLowerCase() === filters.certification.toLowerCase()
        )
      ) {
        return false;
      }
      if (filters.companySize === 'small' && m.counterparty.employees >= 50) return false;
      if (
        filters.companySize === 'medium' &&
        (m.counterparty.employees < 50 || m.counterparty.employees > 150)
      ) {
        return false;
      }
      if (filters.companySize === 'large' && m.counterparty.employees <= 150) return false;

      if (maxBudgetNum != null && !Number.isNaN(maxBudgetNum) && maxBudgetNum > 0) {
        const floor = m.offer.priceMin ?? m.need.budgetMin;
        if (floor != null && floor > maxBudgetNum) return false;
      }
      return true;
    });
  }, [sourceList, filters]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.industry) ||
    Boolean(filters.region) ||
    Boolean(filters.certification) ||
    filters.companySize !== 'all' ||
    Boolean(filters.maxBudgetPerUnit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Discover Matches
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Inspectable two-sided matches for {activeCompany.name} ·{' '}
            <span className="tabular-nums-mono font-medium text-[#15803D]">
              {matchOutput.constraintAccuracyPct}%
            </span>{' '}
            hard-constraint accuracy across {matchOutput.qualifiedMatches.length} qualified results
          </p>
        </div>

        {/* Segmented Direction & Audit Pill Filter (~60% width) */}
        <div className="w-full md:w-[60%] overflow-x-auto">
          <div className="flex items-center gap-1.5 p-1.5 bg-[#DCE2EA] border border-[#CBD5E1] rounded-full shadow-2xs min-w-max sm:min-w-0">
            {(
              [
                {
                  id: 'all',
                  label: `All Qualified (${matchOutput.qualifiedMatches.length})`,
                  activeClass: 'bg-white text-[#0F172A] shadow-sm',
                },
                {
                  id: 'supplier_for_need',
                  label: `Suppliers (${matchOutput.supplierMatches.length})`,
                  activeClass: 'bg-white text-[#1D4ED8] shadow-sm',
                },
                {
                  id: 'buyer_for_offer',
                  label: `Buyers (${matchOutput.buyerMatches.length})`,
                  activeClass: 'bg-white text-[#15803D] shadow-sm',
                },
                {
                  id: 'excluded',
                  label: `Excluded (${matchOutput.excludedMatches.length})`,
                  activeClass: 'bg-white text-[#B91C1C] shadow-sm',
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilters({ ...filters, tab: tab.id })}
                className={`flex-1 px-4 py-2 text-xs font-semibold rounded-full transition-all whitespace-nowrap text-center cursor-pointer ${
                  filters.tab === tab.id
                    ? tab.activeClass
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-white/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 space-y-3 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              placeholder="Search company, product, city..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <select
            aria-label="Filter by industry"
            value={filters.industry}
            onChange={(e) => onChangeFilters({ ...filters, industry: e.target.value })}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="">All industries</option>
            {filterOptions.industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by state"
            value={filters.region}
            onChange={(e) => onChangeFilters({ ...filters, region: e.target.value })}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="">All states</option>
            {filterOptions.regions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by certification"
            value={filters.certification}
            onChange={(e) => onChangeFilters({ ...filters, certification: e.target.value })}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="">All certifications</option>
            {filterOptions.certs.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by company size"
            value={filters.companySize}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                companySize: e.target.value as MatchFilterState['companySize'],
              })
            }
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="all">Any company size</option>
            <option value="small">Small (&lt; 50 staff)</option>
            <option value="medium">Mid-size (50–150)</option>
            <option value="large">Enterprise (&gt; 150)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9] text-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Max price floor (INR):
            </span>
            <input
              type="number"
              step="any"
              value={filters.maxBudgetPerUnit}
              onChange={(e) =>
                onChangeFilters({ ...filters, maxBudgetPerUnit: e.target.value })
              }
              placeholder="e.g. 4.00"
              className="w-28 px-2.5 py-1 text-xs tabular-nums-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[#64748B] tabular-nums">
              Showing {filteredMatches.length} of {sourceList.length} results
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    search: '',
                    industry: '',
                    region: '',
                    certification: '',
                    companySize: 'all',
                    maxBudgetPerUnit: '',
                  })
                }
                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {filters.tab === 'excluded' && (
        <div className="px-5 py-3.5 bg-white border border-[#CBD5E1] rounded-xl shadow-xs text-xs text-[#475569]">
          <strong className="text-[#0F172A]">Hard-Constraint Audit Log:</strong> Candidates below match the product domain
          but were automatically excluded before scoring because they failed mandatory certification, delivery region,
          minimum order quantity, or capacity requirements.
        </div>
      )}

      {/* Match Results Ledger */}
      {filteredMatches.length === 0 ? (
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-12 text-center space-y-2 shadow-xs">
          <p className="text-sm font-semibold text-[#0F172A]">No matches found for the current filters</p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Try clearing a filter, switching between Supplier and Buyer tabs, or adding a new requirement on your Company Profile.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredMatches.map((match) => {
            const existingReq = findExistingRequest(match);
            return (
              <div
                key={match.id}
                className={`bg-white border border-[#CBD5E1] border-l-4 ${
                  match.direction === 'supplier_for_need'
                    ? 'border-l-[#1D4ED8]'
                    : 'border-l-[#15803D]'
                } rounded-xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:border-[#94A3B8] hover:shadow-sm transition-all`}
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <button
                      type="button"
                      onClick={() => onInspectMatch(match)}
                      className="text-base font-semibold text-[#0F172A] hover:text-[#1D4ED8] transition-colors text-left cursor-pointer"
                    >
                      {match.counterparty.name}
                    </button>
                    <span className="text-xs text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span
                      className={`text-xs font-semibold ${
                        match.direction === 'supplier_for_need'
                          ? 'text-[#1D4ED8]'
                          : 'text-[#15803D]'
                      }`}
                    >
                      {match.direction === 'supplier_for_need'
                        ? 'Seller · Supplier for your need'
                        : 'Buyer · Seeking your offer'}
                    </span>
                    {match.isMutual && (
                      <>
                        <span className="text-xs text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="text-xs font-semibold text-[#15803D]">
                          Mutual two-way fit
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-[#64748B]">
                    {match.counterparty.industry} · {match.counterparty.city},{' '}
                    {match.counterparty.state} · {match.counterparty.employees} employees ·{' '}
                    {match.counterparty.yearsActive} yrs active
                    {match.counterparty.certifications.length > 0
                      ? ` · ${match.counterparty.certifications.join(', ')}`
                      : ' · No certifications listed'}
                  </p>

                  <p className="text-sm text-[#334155] leading-relaxed">{match.headlineReason}</p>

                  {/* Hard Constraint Inline Summary */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                    {match.hardConstraints.map((hc) => (
                      <span
                        key={hc.name}
                        className={`inline-flex items-center gap-1 ${
                          hc.passed ? 'text-[#15803D]' : 'text-[#B91C1C] font-medium'
                        }`}
                      >
                        {hc.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {hc.name}: {hc.passed ? hc.actualText : `Failed (${hc.actualText})`}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Score & Actions */}
                <div className="flex items-center lg:flex-col lg:items-end justify-between gap-3 shrink-0 lg:min-w-[180px] pt-3 lg:pt-0 border-t lg:border-t-0 border-[#F1F5F9]">
                  <div className="lg:text-right">
                    {match.qualified ? (
                      <>
                        <p className="text-2xl font-bold text-[#15803D] tabular-nums-mono">
                          {match.score}%
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Rubric score ({match.scoreBreakdown.map((f) => f.earned).join('/')})
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-base font-bold text-[#B91C1C]">Excluded</p>
                        <p className="text-xs text-[#64748B]">
                          {match.failedHardConstraints.length} hard gate
                          {match.failedHardConstraints.length > 1 ? 's' : ''} failed
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectMatch(match)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] border border-[#94A3B8] rounded-lg shadow-2xs hover:bg-[#E2E8F0] hover:border-[#64748B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5 text-[#475569]" />
                      Why it matches
                    </button>
                    {match.qualified && (
                      existingReq ? (
                        <span className="px-3 py-1.5 text-xs font-semibold text-[#475569] bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg capitalize whitespace-nowrap shrink-0">
                          {existingReq.status}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onConnectMatch(match)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] border border-[#1D4ED8] rounded-lg shadow-xs hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Connect
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
