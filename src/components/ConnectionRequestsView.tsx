import React, { useState } from 'react';
import { ArrowLeftRight, Check, CheckCircle2, Clock, Mail, X, XCircle } from 'lucide-react';
import { CompanyProfile, ConnectionRequestRecord } from '../types/dealflow';

interface ConnectionRequestsViewProps {
  activeCompany: CompanyProfile;
  incomingRequests: ConnectionRequestRecord[];
  outgoingRequests: ConnectionRequestRecord[];
  onRespond: (requestId: string, status: 'accepted' | 'rejected') => Promise<void>;
  onSwitchPersona: (companyId: string) => void;
}

export const ConnectionRequestsView: React.FC<ConnectionRequestsViewProps> = ({
  activeCompany,
  incomingRequests,
  outgoingRequests,
  onRespond,
  onSwitchPersona,
}) => {
  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const visibleList = tab === 'incoming' ? incomingRequests : outgoingRequests;

  const handleAction = async (requestId: string, status: 'accepted' | 'rejected') => {
    setUpdatingId(requestId);
    try {
      await onRespond(requestId, status);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Connection Requests
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Review incoming introductions and track sent requests for {activeCompany.name}.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#DCE2EA] border border-[#CBD5E1] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('incoming')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'incoming'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Incoming ({incomingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('outgoing')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'outgoing'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Outgoing ({outgoingRequests.length})
          </button>
        </div>
      </div>

      {/* Helpful Demo Switcher Banner when user has sent requests to demo counterparties */}
      {outgoingRequests.length > 0 && tab === 'outgoing' && (
        <div className="px-5 py-3.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-[#1E3A8A]">
          <span>
            Want to see how the receiving company inspects and accepts your request? Switch active perspective in one click.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {Array.from(
              new Map(
                outgoingRequests.map((r) => [r.receiverCompanyId, r.receiverCompanyName])
              ).entries()
            )
              .slice(0, 3)
              .map(([cid, cname]) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    onSwitchPersona(cid);
                    setTab('incoming');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#1D4ED8] bg-white border border-[#BFDBFE] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  View as {cname}
                </button>
              ))}
          </div>
        </div>
      )}

      {visibleList.length === 0 ? (
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-12 text-center space-y-2 shadow-xs">
          <p className="text-sm font-semibold text-[#0F172A]">
            No {tab} connection requests for {activeCompany.name}
          </p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {tab === 'incoming'
              ? 'When another business matches with your offers or needs and sends an introduction, it will appear here with the exact match rationale.'
              : 'Open Discover Matches, inspect any qualified match, and send an AI-drafted introduction to start a conversation.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleList.map((req) => {
            const isIncoming = tab === 'incoming';
            const otherName = isIncoming ? req.senderCompanyName : req.receiverCompanyName;
            const otherMeta = isIncoming
              ? `${req.senderIndustry} · ${req.senderLocation}`
              : `${req.receiverIndustry} · ${req.receiverLocation}`;

            return (
              <div key={req.id} className="bg-white border border-[#CBD5E1] rounded-xl p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#0F172A]">{otherName}</h2>
                      <span className="text-xs text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="text-xs font-semibold text-[#15803D] tabular-nums-mono">
                        {req.matchScore}% match
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">{otherMeta}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {req.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
                        <Clock className="w-3.5 h-3.5" />
                        Pending review
                      </span>
                    )}
                    {req.status === 'accepted' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Accepted
                      </span>
                    )}
                    {req.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C]">
                        <XCircle className="w-3.5 h-3.5" />
                        Declined
                      </span>
                    )}
                  </div>
                </div>

                {/* Match Rationale Shared with Receiver */}
                <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Why you matched · {req.matchedPairLabel}
                  </p>
                  <p className="text-xs text-[#475569]">{req.matchSummary}</p>
                  {req.constraintHighlights.length > 0 && (
                    <p className="text-xs text-[#15803D] pt-0.5">
                      {req.constraintHighlights.join(' · ')}
                    </p>
                  )}
                </div>

                {/* Introduction Message */}
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isIncoming
                      ? `Introduction from ${req.senderCompanyName}`
                      : `Your introduction to ${req.receiverCompanyName}`}
                  </p>
                  <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">
                    {req.message}
                  </p>
                </div>

                {/* Actions or Accepted Contact Reveal */}
                {req.status === 'accepted' && (
                  <div className="px-4 py-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg flex items-center gap-2.5 text-xs text-[#14532D]">
                    <Mail className="w-4 h-4 shrink-0 text-[#15803D]" />
                    <span>
                      <strong>Shared business contact:</strong> {req.sharedContactOnAccept}
                    </span>
                  </div>
                )}

                {isIncoming && req.status === 'pending' && (
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F1F5F9]">
                    <button
                      type="button"
                      disabled={updatingId === req.id}
                      onClick={() => void handleAction(req.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === req.id}
                      onClick={() => void handleAction(req.id, 'accepted')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Accept Connection
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
