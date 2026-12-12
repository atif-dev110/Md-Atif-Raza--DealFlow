import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, Loader2, ShieldCheck, UserCheck, X, XCircle } from 'lucide-react';
import ColorBends from './core/ColorBends';
import CRTWarp from './core/CRTWarp';
import { TextLoop } from './core/text-loop';
import { DealFlowProcessSection } from './DealFlowProcessSection';

interface AuthGateProps {
  onSignInWithGoogle: () => Promise<void>;
  onContinueAsDemo: (startingCompanyId: string) => void;
  loading: boolean;
  error: string | null;
}

const DEMO_START_OPTIONS = [
  { id: 'c001', name: 'Sharma Foods', meta: 'Food processing · Bhopal, MP' },
  { id: 'c002', name: 'Narmada Flexipack', meta: 'Packaging · Indore, MP' },
  { id: 'c004', name: 'Malwa Crunch', meta: 'D2C Snack Brand · Ujjain, MP' },
];

export const AuthGate: React.FC<AuthGateProps> = ({
  onSignInWithGoogle,
  onContinueAsDemo,
  loading,
  error,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'getstarted' | null>(null);
  const [selectedDemoId, setSelectedDemoId] = useState<string>('c001');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY >= 80);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!authModalMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalMode(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalMode]);

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col overflow-x-clip">
      <header className="fixed top-0 left-0 right-0 z-30 w-full px-3 sm:px-6 pt-3 sm:pt-4">
        <div
          className={`max-w-6xl mx-auto px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-full border flex items-center justify-between gap-2 sm:gap-6 transition-all duration-300 ${
            isScrolled
              ? 'bg-[#09090B] border-white/10 text-white shadow-lg shadow-black/15'
              : 'bg-white border-[#E2E8F0] text-[#09090B] shadow-md shadow-black/15'
          }`}
        >
          <span
            className={`text-sm sm:text-base font-bold tracking-[0.14em] sm:tracking-[0.16em] uppercase font-display whitespace-nowrap shrink-0 transition-colors duration-300 ${
              isScrolled ? 'text-white' : 'text-[#09090B]'
            }`}
          >
            DealFlow
          </span>
          <span
            className={`hidden md:inline text-sm whitespace-nowrap shrink-0 transition-colors duration-300 ${
              isScrolled ? 'text-white/80' : 'text-[#334155]'
            }`}
          >
            Two-sided B2B matchmaking · 100 verified sample profiles
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalMode('signin')}
              disabled={loading}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-full border disabled:opacity-60 transition-colors duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                isScrolled
                  ? 'border-white/25 text-white hover:bg-white/10'
                  : 'border-[#CBD5E1] text-[#09090B] hover:bg-[#F8FAFC]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthModalMode('getstarted')}
              disabled={loading}
              className={`px-3.5 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-full disabled:opacity-60 transition-colors duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                isScrolled
                  ? 'bg-[#FAF9F5] text-[#09090B] hover:bg-white'
                  : 'bg-[#1C1917] text-white hover:bg-black'
              }`}
            >
              {loading ? 'Signing in...' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Hero Section (ColorBends Background + Headline Only) */}
      <section className="relative h-[100dvh] min-h-[560px] w-full bg-[#09090B] overflow-hidden flex items-center justify-center px-6">
        <div className="absolute inset-0 w-full h-full">
          <ColorBends
            colors={['#ff5c7a', '#8a5cff', '#00ffd1']}
            rotation={90}
            speed={0.2}
            scale={1}
            frequency={1}
            warpStrength={1}
            mouseInfluence={1}
            noise={0.15}
            parallax={0.5}
            iterations={1}
            intensity={1.5}
            bandWidth={6}
            transparent
            color="#3b82f6"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-0 bg-[#09090B]/25"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-5xl mx-auto text-center pointer-events-none">
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.12] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
            <TextLoop
              className="overflow-y-clip text-[#00ffd1] align-bottom"
              transition={{
                type: 'spring',
                stiffness: 900,
                damping: 80,
                mass: 10,
              }}
              variants={{
                initial: {
                  y: 20,
                  rotateX: 90,
                  opacity: 0,
                  filter: 'blur(4px)',
                },
                animate: {
                  y: 0,
                  rotateX: 0,
                  opacity: 1,
                  filter: 'blur(0px)',
                },
                exit: {
                  y: -20,
                  rotateX: -90,
                  opacity: 0,
                  filter: 'blur(4px)',
                },
              }}
            >
              <span>Buyer</span>
              <span>Seller</span>
              <span>Deals</span>
            </TextLoop>{' '}
            for your B2B business at one place.
          </h1>
        </div>
      </section>

      {/* Dynamic 7-Step DealFlow Process Bar */}
      <DealFlowProcessSection />

      {/* Below-the-Fold Platform Overview & Live Match Preview */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6 sm:space-y-8 min-w-0">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#1D4ED8]">
              Tinder for Business
            </p>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
              Describe what your company needs or offers in plain language. DealFlow structures your
              commercial terms, enforces hard constraints like FSSAI certification, delivery region,
              and minimum order quantity, and explains every match before you connect.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setAuthModalMode('getstarted')}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <span>{loading ? 'Connecting your workspace...' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {error && !authModalMode && (
              <p className="text-sm text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}
            <p className="text-xs text-[#64748B]">
              Includes instant demo persona switching between Sharma Foods, Narmada Flexipack, Malwa
              Crunch, or your own company profile.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#E2E8F0]">
            <div>
              <p className="text-2xl font-semibold text-[#0F172A] tabular-nums-mono">100</p>
              <p className="text-xs text-[#64748B] mt-1">B2B company profiles</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-[#0F172A] tabular-nums-mono">100%</p>
              <p className="text-xs text-[#64748B] mt-1">Hard-constraint accuracy</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-[#0F172A] tabular-nums-mono">2-Way</p>
              <p className="text-xs text-[#64748B] mt-1">Buyer &amp; seller discovery</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="bg-[#ECEFF4] border border-[#CBD5E1] rounded-2xl overflow-hidden shadow-lg shadow-slate-900/5">
            <div className="bg-white px-5 sm:px-6 py-4 border-b border-[#CBD5E1] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] truncate">
                    Live Match Preview · Sharma Foods
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5 truncate">
                    Food processing · Bhopal, Madhya Pradesh · FSSAI
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#15803D] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                Inspectable Rubric
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5">
              {/* Matched Seller Card */}
              <div className="bg-white border border-[#CBD5E1] border-l-4 border-l-[#1D4ED8] rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Matched Seller · Pouch Need
                    </p>
                    <h2 className="text-base font-bold text-[#0F172A] mt-0.5">
                      Narmada Flexipack
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Packaging · Indore, MP · 120 employees · FSSAI, ISO 9001
                    </p>
                  </div>
                  <div className="text-right shrink-0 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0]">
                    <p className="text-lg font-bold text-[#15803D] tabular-nums-mono leading-tight">
                      99%
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#15803D]">
                      Qualified
                    </p>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                  Supplies FSSAI-compliant flexible laminate pouches (MOQ 10,000 ≤ 20,000, ₹2.80–₹5.50
                  overlaps ₹2.50–₹4.00, serves Madhya Pradesh).
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#15803D] pt-2.5 border-t border-[#E2E8F0]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> FSSAI verified
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Delivers to MP
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> MOQ 10k ≤ 20k
                  </span>
                </div>
              </div>

              {/* Matched Buyer Card */}
              <div className="bg-white border border-[#CBD5E1] border-l-4 border-l-[#15803D] rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                      Matched Buyer · Spare Capacity
                    </p>
                    <h2 className="text-base font-bold text-[#0F172A] mt-0.5">Malwa Crunch</h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      D2C Food Brand · Ujjain, MP · Needs 2 tonnes/month namkeen
                    </p>
                  </div>
                  <div className="text-right shrink-0 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0]">
                    <p className="text-lg font-bold text-[#15803D] tabular-nums-mono leading-tight">
                      98%
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#15803D]">
                      Reverse fit
                    </p>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                  Matches Sharma Foods&apos; 8 tonnes/month spare fried snack line with FSSAI compliance
                  in Madhya Pradesh.
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#15803D] pt-2.5 border-t border-[#E2E8F0]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> FSSAI compliant
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Capacity 8t ≥ 2t
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Serves MP
                  </span>
                </div>
              </div>

              {/* Hard-Constraint Exclusion Card */}
              <div className="bg-[#FEF2F2]/80 border border-[#FECACA] border-l-4 border-l-[#B91C1C] rounded-xl px-4 sm:px-5 py-3.5 shadow-2xs flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                    Hard-Constraint Exclusion
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    Coastal Pack Solutions (Chennai)
                  </p>
                  <p className="text-xs text-[#991B1B] mt-1 inline-flex items-start gap-1.5 leading-relaxed">
                    <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Missing FSSAI · Does not serve MP · MOQ 50k &gt; 20k</span>
                  </p>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg tabular-nums-mono shrink-0">
                  Excluded
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* CRTWarp Footer */}
      <footer className="relative w-full min-h-[260px] sm:min-h-[300px] bg-[#120f17] border-t border-white/10 overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 w-full h-full">
          <CRTWarp
            color="#c755f7"
            backgroundColor="#120f17"
            mask="aperture"
            curvature={0.25}
            persistence={0.4}
          />
        </div>
        <div
          className="pointer-events-none absolute inset-0 bg-[#120f17]/35"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-6 py-14 sm:py-16 text-center pointer-events-none space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E9D5FF]/85">
            DealFlow · ProjectNeil
          </p>
          <p className="text-2xl sm:text-4xl font-bold tracking-tight text-white font-display drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
            MADE BY Md Atif Raza
          </p>
          <p className="text-sm sm:text-base font-medium tracking-wide text-[#F3E8FF]/90">
            Developer &amp; Software Engineer
          </p>
        </div>
      </footer>

      {/* Sign In / Get Started Authentication Modal */}
      {authModalMode && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-[#0F172A]/45 backdrop-blur-[2px] p-3 sm:p-4 flex items-center justify-center"
          onClick={() => setAuthModalMode(null)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xl flex flex-col my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F0] flex items-start justify-between gap-4 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {authModalMode === 'signin'
                    ? 'Sign in to DealFlow'
                    : 'Get started with DealFlow'}
                </h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Connect with Google for cloud persistence or launch immediately as a demo user.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalMode(null)}
                aria-label="Close sign in dialog"
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain flex-1">
              {/* Method 1: Google Sign-In */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => void onSignInWithGoogle()}
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] rounded-xl hover:bg-[#F8FAFC] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
                  ) : (
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                      />
                    </svg>
                  )}
                  <span>{loading ? 'Signing in with Google...' : 'Continue with Google'}</span>
                </button>
                <p className="text-[11px] text-[#64748B] text-center">
                  Saves your company profiles, AI intakes, and connection requests to Firebase Firestore.
                </p>
              </div>

              {error && (
                <div className="px-3.5 py-2.5 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                  {error}
                </div>
              )}

              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-[#E2E8F0]" />
                <span className="px-3 bg-white text-xs text-[#64748B] whitespace-nowrap">
                  or explore instantly
                </span>
                <div className="w-full border-t border-[#E2E8F0]" />
              </div>

              {/* Method 2: Instant Demo User */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Select starting demo company
                  </p>
                  <div className="space-y-1.5">
                    {DEMO_START_OPTIONS.map((opt) => {
                      const active = selectedDemoId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedDemoId(opt.id)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            active
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]/60'
                              : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-semibold text-[#0F172A]">{opt.name}</p>
                            <p className="text-[11px] text-[#64748B] mt-0.5">{opt.meta}</p>
                          </div>
                          <span
                            className={`text-xs font-medium ${
                              active ? 'text-[#1D4ED8]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {active ? 'Selected' : 'Select'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode(null);
                    onContinueAsDemo(selectedDemoId);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#09090B] rounded-xl hover:bg-[#1E293B] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Continue as Demo User</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] text-[#64748B] text-center">
                  Full access to 100 profiles, Gemini intake, two-sided matching, and connection requests—no account required.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
