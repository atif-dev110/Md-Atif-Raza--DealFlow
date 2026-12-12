import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Send, X } from 'lucide-react';
import { generateConnectionIntro } from '../services/aiClient';
import { MatchCandidate } from '../types/dealflow';

interface ConnectionModalProps {
  match: MatchCandidate | null;
  onClose: () => void;
  onSend: (match: MatchCandidate, message: string) => Promise<void>;
}

function buildFallbackTemplate(match: MatchCandidate): string {
  const { activeCompany, counterparty, need, offer, direction } = match;
  if (direction === 'supplier_for_need') {
    return `Hello ${counterparty.name} team, we are ${activeCompany.name} based in ${activeCompany.city}, ${activeCompany.state}. We are sourcing ${need.title.toLowerCase()} (${need.quantityText || 'regular monthly volume'}) with delivery in ${need.deliveryRegion || activeCompany.state}, and your ${offer.title.toLowerCase()} meets our certification and order quantity requirements. Could we share specifications and request sample pricing this week?`;
  }
  return `Hello ${counterparty.name} team, we are ${activeCompany.name} from ${activeCompany.city}, ${activeCompany.state}. We noticed your requirement for ${need.title.toLowerCase()} and have matching capability through our ${offer.title.toLowerCase()} covering ${need.deliveryRegion || counterparty.state}. We would be glad to share our facility credentials and discuss monthly volumes on a short call.`;
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({
  match,
  onClose,
  onSend,
}) => {
  const [message, setMessage] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const runDraft = async (target: MatchCandidate) => {
    setDrafting(true);
    setDraftError(null);
    try {
      const reasons = target.hardConstraints
        .filter((hc) => hc.passed)
        .map((hc) => hc.reason);
      const intro = await generateConnectionIntro({
        senderName: target.activeCompany.name,
        senderLocation: `${target.activeCompany.city}, ${target.activeCompany.state}`,
        receiverName: target.counterparty.name,
        receiverLocation: `${target.counterparty.city}, ${target.counterparty.state}`,
        direction: target.direction,
        needTitle: target.need.title,
        offerTitle: target.offer.title,
        matchScore: target.score,
        reasons,
      });
      setMessage(intro);
    } catch (err) {
      setDraftError(
        err instanceof Error
          ? `${err.message} You can edit the starter introduction below.`
          : 'Could not reach Gemini; loaded editable template.'
      );
      setMessage(buildFallbackTemplate(target));
    } finally {
      setDrafting(false);
    }
  };

  useEffect(() => {
    if (match) {
      setMessage('');
      setSendError(null);
      void runDraft(match);
    }
  }, [match]);

  if (!match) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 10) {
      setSendError('Please include a brief introduction before sending.');
      return;
    }
    setSendError(null);
    setSending(true);
    try {
      await onSend(match, message.trim());
      onClose();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not send connection request.');
    } finally {
      setSending(false);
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
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0F172A] truncate">
              Connect with {match.counterparty.name}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 truncate">
              From {match.activeCompany.name} · {match.score}% qualified match
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close connection modal"
            className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain flex-1">
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1.5">
              <p className="text-xs font-semibold text-[#0F172A]">
                Match Context Shared with {match.counterparty.name}
              </p>
              <p className="text-xs text-[#475569]">{match.headlineReason}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-[#15803D]">
                {match.hardConstraints.map((hc) => (
                  <span key={hc.name} className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {hc.name}: {hc.actualText}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#0F172A]">
                  Introduction Message (Editable)
                </label>
                <button
                  type="button"
                  disabled={drafting}
                  onClick={() => void runDraft(match)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${drafting ? 'animate-spin' : ''}`} />
                  {drafting ? 'Drafting via Gemini...' : 'Regenerate intro'}
                </button>
              </div>

              {drafting && !message ? (
                <div className="h-32 flex items-center justify-center bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-xs text-[#64748B] gap-2 px-4 text-center">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8] shrink-0" />
                  Generating a concise introduction from your match rationale...
                </div>
              ) : (
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  maxLength={1200}
                  className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8] leading-relaxed"
                />
              )}

              {draftError && <p className="text-xs text-[#B45309]">{draftError}</p>}
              {sendError && <p className="text-xs text-[#B91C1C]">{sendError}</p>}
            </div>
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
              disabled={sending || drafting || !message.trim()}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Connection Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
