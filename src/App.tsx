import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Building2,
  Compass,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { CompanyProfileView } from './components/CompanyProfileView';
import { ConnectionModal } from './components/ConnectionModal';
import { ConnectionRequestsView } from './components/ConnectionRequestsView';
import { DashboardView } from './components/DashboardView';
import { DiscoverMatchesView } from './components/DiscoverMatchesView';
import { EditableNeedInput, EditableOfferInput } from './components/EditListingModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MatchDetailDrawer } from './components/MatchDetailDrawer';
import {
  OnboardingCompanyInput,
  OnboardingWizardModal,
} from './components/OnboardingWizardModal';
import { IntakeSavePayload } from './components/StructuredIntakePanel';
import { SEED_COMPANIES } from './data/seedCompanies';
import { runMatchingEngine } from './engine/matcher';
import { auth, googleProvider } from './firebase';
import {
  addNeedToFirestore,
  addOfferToFirestore,
  createCompanyInFirestore,
  deleteNeedFromFirestore,
  deleteOfferFromFirestore,
  respondToConnectionRequest,
  sendConnectionRequestToFirestore,
  StoredCompanyDoc,
  subscribeConnectionRequests,
  subscribeUserCompanies,
  subscribeUserNeeds,
  subscribeUserOffers,
  updateCompanyInFirestore,
  updateNeedInFirestore,
  updateOfferInFirestore,
} from './services/dealflowStore';
import {
  CompanyNeed,
  CompanyOffer,
  CompanyProfile,
  ConnectionRequestRecord,
  MatchCandidate,
  MatchFilterState,
} from './types/dealflow';

type ActiveView = 'dashboard' | 'matches' | 'profile' | 'requests';

const DEMO_PERSONA_IDS = ['c001', 'c002', 'c004'];
const DEMO_STORAGE_KEY = 'dealflow_demo_workspace_v1';
const SEED_HIDDEN_KEY = 'dealflow_hidden_seed_listings_v1';

interface HiddenSeedListings {
  needs: string[];
  offers: string[];
}

function loadHiddenSeedListings(): HiddenSeedListings {
  try {
    const raw = localStorage.getItem(SEED_HIDDEN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        needs: Array.isArray(parsed.needs) ? parsed.needs : [],
        offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      };
    }
  } catch {
    // ignore
  }
  return { needs: [], offers: [] };
}

interface DemoSessionState {
  active: boolean;
  companies: StoredCompanyDoc[];
  offers: CompanyOffer[];
  needs: CompanyNeed[];
  requests: ConnectionRequestRecord[];
}

function loadDemoState(): DemoSessionState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        active: Boolean(parsed.active),
        companies: Array.isArray(parsed.companies) ? parsed.companies : [],
        offers: Array.isArray(parsed.offers) ? parsed.offers : [],
        needs: Array.isArray(parsed.needs) ? parsed.needs : [],
        requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      };
    }
  } catch {
    // ignore storage parse error
  }
  return { active: false, companies: [], offers: [], needs: [], requests: [] };
}

function makeLocalId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function DealFlowWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Instant Demo User state (persisted locally so demo flow works end-to-end without Google login)
  const [demoState, setDemoState] = useState<DemoSessionState>(() => loadDemoState());
  const [hiddenSeeds, setHiddenSeeds] = useState<HiddenSeedListings>(() => loadHiddenSeedListings());

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCompanyId, setActiveCompanyId] = useState<string>('c001');

  // Live Firestore state (when signed in via Google)
  const [fsCompanies, setFsCompanies] = useState<StoredCompanyDoc[]>([]);
  const [fsCompaniesLoaded, setFsCompaniesLoaded] = useState(false);
  const [fsOffers, setFsOffers] = useState<CompanyOffer[]>([]);
  const [fsNeeds, setFsNeeds] = useState<CompanyNeed[]>([]);
  const [fsRequests, setFsRequests] = useState<ConnectionRequestRecord[]>([]);
  const [storeError, setStoreError] = useState<Error | null>(null);

  // First-time Google onboarding wizard state
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingEvaluatedUid, setOnboardingEvaluatedUid] = useState<string | null>(null);

  // Overlays & toast
  const [inspectedMatch, setInspectedMatch] = useState<MatchCandidate | null>(null);
  const [connectingMatch, setConnectingMatch] = useState<MatchCandidate | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const [filters, setFilters] = useState<MatchFilterState>({
    tab: 'all',
    search: '',
    industry: '',
    region: '',
    certification: '',
    companySize: 'all',
    maxBudgetPerUnit: '',
  });

  if (storeError) {
    throw storeError;
  }

  const isDemoMode = !user && demoState.active;

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
    } catch {
      // ignore storage quota errors
    }
  }, [demoState]);

  useEffect(() => {
    try {
      localStorage.setItem(SEED_HIDDEN_KEY, JSON.stringify(hiddenSeeds));
    } catch {
      // ignore storage quota errors
    }
  }, [hiddenSeeds]);

  const showToast = (
    message: string,
    actionLabel?: string,
    onAction?: () => void
  ) => {
    setToast({ message, actionLabel, onAction });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Auth readiness subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Firestore real-time subscriptions (gated strictly on authReady && uid)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setFsCompanies([]);
      setFsCompaniesLoaded(false);
      setFsOffers([]);
      setFsNeeds([]);
      setFsRequests([]);
      setOnboardingOpen(false);
      setOnboardingEvaluatedUid(null);
      return;
    }

    setFsCompaniesLoaded(false);
    const unsubCompanies = subscribeUserCompanies(
      uid,
      (rows) => {
        setFsCompanies(rows);
        setFsCompaniesLoaded(true);
      },
      setStoreError
    );
    const unsubOffers = subscribeUserOffers(uid, setFsOffers, setStoreError);
    const unsubNeeds = subscribeUserNeeds(uid, setFsNeeds, setStoreError);
    const unsubRequests = subscribeConnectionRequests(uid, setFsRequests, setStoreError);

    return () => {
      unsubCompanies();
      unsubOffers();
      unsubNeeds();
      unsubRequests();
    };
  }, [authReady, uid]);

  // Evaluate first-time onboarding once initial Firestore companies snapshot arrives
  useEffect(() => {
    if (!uid || isDemoMode || !fsCompaniesLoaded) return;
    if (onboardingEvaluatedUid === uid) return;

    setOnboardingEvaluatedUid(uid);

    if (fsCompanies.length > 0) {
      // Returning user with their own company: default directly to their first company
      setActiveCompanyId(fsCompanies[0].id);
      return;
    }

    let dismissed = false;
    try {
      dismissed = localStorage.getItem(`dealflow_onboarding_dismissed_${uid}`) === '1';
    } catch {
      dismissed = false;
    }

    if (!dismissed) {
      setOnboardingOpen(true);
    }
  }, [uid, isDemoMode, fsCompaniesLoaded, fsCompanies, onboardingEvaluatedUid]);

  const userCompanies = isDemoMode ? demoState.companies : fsCompanies;
  const userOffers = isDemoMode ? demoState.offers : fsOffers;
  const userNeeds = isDemoMode ? demoState.needs : fsNeeds;
  const requests = isDemoMode ? demoState.requests : fsRequests;

  // Merge 100-company seed catalog + user/demo companies, offers, and needs
  const allCompanies: CompanyProfile[] = useMemo(() => {
    const map = new Map<string, CompanyProfile>();
    const hiddenNeedSet = new Set(hiddenSeeds.needs);
    const hiddenOfferSet = new Set(hiddenSeeds.offers);

    for (const seed of SEED_COMPANIES) {
      map.set(seed.id, {
        ...seed,
        offers: seed.offers.filter((o) => !hiddenOfferSet.has(o.id)),
        needs: seed.needs.filter((n) => !hiddenNeedSet.has(n.id)),
      });
    }

    for (const custom of userCompanies) {
      const existing = map.get(custom.id);
      map.set(custom.id, {
        id: custom.id,
        ownerId: custom.ownerId,
        name: custom.name,
        industry: custom.industry,
        city: custom.city,
        state: custom.state,
        employees: custom.employees,
        yearsActive: custom.yearsActive,
        certifications: custom.certifications,
        contactSummary: custom.contactSummary,
        offers: existing ? [...existing.offers] : [],
        needs: existing ? [...existing.needs] : [],
        source: 'firestore',
      });
    }

    for (const offer of userOffers) {
      const target = map.get(offer.companyId);
      if (target) {
        target.offers = [offer, ...target.offers];
      }
    }

    for (const need of userNeeds) {
      const target = map.get(need.companyId);
      if (target) {
        target.needs = [need, ...target.needs];
      }
    }

    return Array.from(map.values());
  }, [userCompanies, userOffers, userNeeds, hiddenSeeds]);

  const activeCompany = useMemo(() => {
    return allCompanies.find((c) => c.id === activeCompanyId) || allCompanies[0];
  }, [allCompanies, activeCompanyId]);

  const switcherCompanies = useMemo(() => {
    const demos = DEMO_PERSONA_IDS.map((id) => allCompanies.find((c) => c.id === id)).filter(
      Boolean
    ) as CompanyProfile[];
    const customList = allCompanies.filter((c) => c.source === 'firestore');
    const extras: CompanyProfile[] = [];
    if (
      activeCompany &&
      !demos.some((d) => d.id === activeCompany.id) &&
      !customList.some((c) => c.id === activeCompany.id)
    ) {
      extras.push(activeCompany);
    }
    return [...demos, ...customList, ...extras];
  }, [allCompanies, activeCompany]);

  // Deterministic two-sided matching engine
  const matchOutput = useMemo(() => {
    return runMatchingEngine(activeCompany, allCompanies);
  }, [activeCompany, allCompanies]);

  const incomingRequests = useMemo(
    () => requests.filter((r) => r.receiverCompanyId === activeCompany.id),
    [requests, activeCompany.id]
  );

  const outgoingRequests = useMemo(
    () => requests.filter((r) => r.senderCompanyId === activeCompany.id),
    [requests, activeCompany.id]
  );

  const pendingIncomingCount = useMemo(
    () => incomingRequests.filter((r) => r.status === 'pending').length,
    [incomingRequests]
  );

  const findExistingRequest = (match: MatchCandidate): ConnectionRequestRecord | undefined => {
    return requests.find(
      (r) =>
        (r.senderCompanyId === match.activeCompany.id &&
          r.receiverCompanyId === match.counterparty.id) ||
        (r.senderCompanyId === match.counterparty.id &&
          r.receiverCompanyId === match.activeCompany.id)
    );
  };

  const handleSignInWithGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setDemoState((prev) => ({ ...prev, active: false }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleContinueAsDemo = (startingCompanyId: string) => {
    setActiveCompanyId(startingCompanyId || 'c001');
    setActiveView('dashboard');
    setDemoState((prev) => ({ ...prev, active: true }));
    showToast('Signed in as Demo User. Switch companies anytime from the left sidebar.');
  };

  const handleSignOut = async () => {
    if (user) {
      await signOut(auth);
    }
    setDemoState((prev) => ({ ...prev, active: false }));
    setInspectedMatch(null);
    setConnectingMatch(null);
  };

  const handleSaveIntake = async (
    payload: IntakeSavePayload,
    overrideCompanyId?: string,
    overrideCompanyState?: string
  ) => {
    const targetCompanyId = overrideCompanyId || activeCompany.id;
    const targetCompanyState = overrideCompanyState || activeCompany.state;

    if (payload.kind === 'need') {
      if (isDemoMode) {
        const newNeed: CompanyNeed = {
          id: makeLocalId('need'),
          companyId: targetCompanyId,
          ownerId: 'demo-user',
          title: payload.title,
          category: payload.category,
          description: payload.description,
          quantityText: payload.quantityText || undefined,
          quantityValue: payload.quantityValue ?? undefined,
          quantityUnit: payload.quantityUnit || undefined,
          budgetMin: payload.budgetMin ?? undefined,
          budgetMax: payload.budgetMax ?? undefined,
          budgetUnit: payload.priceUnit || undefined,
          requiredCertifications: payload.certifications,
          deliveryRegion: payload.deliveryRegion || undefined,
          source: 'firestore',
        };
        setDemoState((prev) => ({ ...prev, needs: [newNeed, ...prev.needs] }));
      } else {
        await addNeedToFirestore({
          companyId: targetCompanyId,
          title: payload.title,
          category: payload.category,
          description: payload.description,
          quantityText: payload.quantityText,
          quantityValue: payload.quantityValue,
          quantityUnit: payload.quantityUnit,
          budgetMin: payload.budgetMin,
          budgetMax: payload.budgetMax,
          budgetUnit: payload.priceUnit,
          requiredCertifications: payload.certifications,
          deliveryRegion: payload.deliveryRegion,
        });
      }
      showToast(
        `Saved requirement "${payload.title}" and recalculated matches.`,
        'View matches',
        () => {
          setFilters((prev) => ({ ...prev, tab: 'supplier_for_need' }));
          setActiveView('matches');
        }
      );
    } else {
      const regions =
        payload.regionsServed.length > 0 ? payload.regionsServed : [targetCompanyState];
      if (isDemoMode) {
        const newOffer: CompanyOffer = {
          id: makeLocalId('offer'),
          companyId: targetCompanyId,
          ownerId: 'demo-user',
          title: payload.title,
          category: payload.category,
          description: payload.description,
          minOrderText: payload.minOrderText || undefined,
          minOrderValue: payload.minOrderValue ?? undefined,
          minOrderUnit: payload.minOrderUnit || undefined,
          capacityValue: payload.quantityValue ?? undefined,
          capacityUnit: payload.quantityUnit || undefined,
          priceMin: payload.budgetMin ?? undefined,
          priceMax: payload.budgetMax ?? undefined,
          priceUnit: payload.priceUnit || undefined,
          regionsServed: regions,
          source: 'firestore',
        };
        setDemoState((prev) => ({ ...prev, offers: [newOffer, ...prev.offers] }));
      } else {
        await addOfferToFirestore({
          companyId: targetCompanyId,
          title: payload.title,
          category: payload.category,
          description: payload.description,
          minOrderText: payload.minOrderText,
          minOrderValue: payload.minOrderValue,
          minOrderUnit: payload.minOrderUnit,
          capacityValue: payload.quantityValue,
          capacityUnit: payload.quantityUnit,
          priceMin: payload.budgetMin,
          priceMax: payload.budgetMax,
          priceUnit: payload.priceUnit,
          regionsServed: regions,
        });
      }
      showToast(
        `Saved capability "${payload.title}" and recalculated matches.`,
        'View buyers',
        () => {
          setFilters((prev) => ({ ...prev, tab: 'buyer_for_offer' }));
          setActiveView('matches');
        }
      );
    }
  };

  const handleSendConnection = async (match: MatchCandidate, message: string) => {
    if (isDemoMode) {
      const now = Date.now();
      const newReq: ConnectionRequestRecord = {
        id: makeLocalId('req'),
        senderCompanyId: match.activeCompany.id,
        senderCompanyName: match.activeCompany.name,
        senderIndustry: match.activeCompany.industry,
        senderLocation: `${match.activeCompany.city}, ${match.activeCompany.state}`,
        receiverCompanyId: match.counterparty.id,
        receiverCompanyName: match.counterparty.name,
        receiverIndustry: match.counterparty.industry,
        receiverLocation: `${match.counterparty.city}, ${match.counterparty.state}`,
        senderUid: 'demo-user',
        receiverUid: 'demo-user',
        direction: match.direction,
        matchScore: match.score,
        matchedPairLabel: `${match.need.title} ↔ ${match.offer.title}`,
        matchSummary: match.detailedSummary,
        constraintHighlights: match.hardConstraints.map((hc) => `${hc.name}: ${hc.actualText}`),
        message,
        status: 'pending',
        sharedContactOnAccept: match.counterparty.contactSummary,
        createdAtMs: now,
        updatedAtMs: now,
      };
      setDemoState((prev) => ({ ...prev, requests: [newReq, ...prev.requests] }));
    } else {
      await sendConnectionRequestToFirestore({
        sender: match.activeCompany,
        receiver: match.counterparty,
        direction: match.direction,
        matchScore: match.score,
        matchedPairLabel: `${match.need.title} ↔ ${match.offer.title}`,
        matchSummary: match.detailedSummary,
        constraintHighlights: match.hardConstraints.map((hc) => `${hc.name}: ${hc.actualText}`),
        message,
      });
    }

    const targetId = match.counterparty.id;
    const targetName = match.counterparty.name;
    showToast(
      `Connection request sent to ${targetName}.`,
      `Switch to ${targetName}`,
      () => {
        setActiveCompanyId(targetId);
        setActiveView('requests');
      }
    );
  };

  const handleRespondRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === requestId ? { ...r, status, updatedAtMs: Date.now() } : r
        ),
      }));
    } else {
      await respondToConnectionRequest(requestId, status);
    }
    showToast(
      status === 'accepted'
        ? 'Connection accepted. Business contact details are now shared.'
        : 'Connection request declined.'
    );
  };

  const handleCreateCompany = async (input: OnboardingCompanyInput): Promise<string> => {
    let createdId: string;
    if (isDemoMode) {
      createdId = makeLocalId('comp');
      const docItem: StoredCompanyDoc = {
        id: createdId,
        ownerId: 'demo-user',
        ...input,
        visibility: 'public',
      };
      setDemoState((prev) => ({ ...prev, companies: [docItem, ...prev.companies] }));
      setActiveCompanyId(createdId);
    } else {
      createdId = await createCompanyInFirestore(input);
      setActiveCompanyId(createdId);
    }
    showToast(`Registered ${input.name}. Add a need or offer to discover matches.`);
    return createdId;
  };

  const handleDismissOnboarding = () => {
    if (uid) {
      try {
        localStorage.setItem(`dealflow_onboarding_dismissed_${uid}`, '1');
      } catch {
        // ignore storage errors
      }
    }
    setOnboardingOpen(false);
  };

  const handleCompleteOnboarding = (goToMatches: boolean) => {
    if (uid) {
      try {
        localStorage.setItem(`dealflow_onboarding_dismissed_${uid}`, '1');
      } catch {
        // ignore storage errors
      }
    }
    setOnboardingOpen(false);
    if (goToMatches) {
      setFilters((prev) => ({ ...prev, tab: 'all' }));
      setActiveView('matches');
    } else {
      setActiveView('dashboard');
    }
  };

  const handleUpdateCompany = async (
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
  ) => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        companies: prev.companies.map((c) => (c.id === companyId ? { ...c, ...input } : c)),
      }));
    } else {
      await updateCompanyInFirestore(companyId, input);
    }
    showToast(`Updated profile for ${input.name}.`);
  };

  const handleUpdateNeed = async (need: CompanyNeed, updated: EditableNeedInput) => {
    if (need.source === 'seed') {
      // Hide starter seed listing and save edited version as an owned Firestore/demo entry
      setHiddenSeeds((prev) => ({
        ...prev,
        needs: prev.needs.includes(need.id) ? prev.needs : [...prev.needs, need.id],
      }));
      if (isDemoMode) {
        const replacement: CompanyNeed = {
          id: makeLocalId('need'),
          companyId: need.companyId,
          ownerId: 'demo-user',
          title: updated.title,
          category: updated.category,
          description: updated.description,
          quantityText: updated.quantityText || undefined,
          quantityValue: updated.quantityValue ?? undefined,
          quantityUnit: updated.quantityUnit || undefined,
          budgetMin: updated.budgetMin ?? undefined,
          budgetMax: updated.budgetMax ?? undefined,
          budgetUnit: updated.budgetUnit || undefined,
          requiredCertifications: updated.requiredCertifications,
          deliveryRegion: updated.deliveryRegion || undefined,
          source: 'firestore',
        };
        setDemoState((prev) => ({ ...prev, needs: [replacement, ...prev.needs] }));
      } else {
        await addNeedToFirestore({
          companyId: need.companyId,
          title: updated.title,
          category: updated.category,
          description: updated.description,
          quantityText: updated.quantityText,
          quantityValue: updated.quantityValue,
          quantityUnit: updated.quantityUnit,
          budgetMin: updated.budgetMin,
          budgetMax: updated.budgetMax,
          budgetUnit: updated.budgetUnit,
          requiredCertifications: updated.requiredCertifications,
          deliveryRegion: updated.deliveryRegion,
        });
      }
    } else if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        needs: prev.needs.map((n) =>
          n.id === need.id
            ? {
                ...n,
                title: updated.title,
                category: updated.category,
                description: updated.description,
                quantityText: updated.quantityText || undefined,
                quantityValue: updated.quantityValue ?? undefined,
                quantityUnit: updated.quantityUnit || undefined,
                budgetMin: updated.budgetMin ?? undefined,
                budgetMax: updated.budgetMax ?? undefined,
                budgetUnit: updated.budgetUnit || undefined,
                requiredCertifications: updated.requiredCertifications,
                deliveryRegion: updated.deliveryRegion || undefined,
              }
            : n
        ),
      }));
    } else {
      await updateNeedInFirestore(need.id, updated);
    }
    showToast(`Updated requirement "${updated.title}" and recalculated matches.`);
  };

  const handleUpdateOffer = async (offer: CompanyOffer, updated: EditableOfferInput) => {
    const regions =
      updated.regionsServed.length > 0 ? updated.regionsServed : [activeCompany.state];
    if (offer.source === 'seed') {
      setHiddenSeeds((prev) => ({
        ...prev,
        offers: prev.offers.includes(offer.id) ? prev.offers : [...prev.offers, offer.id],
      }));
      if (isDemoMode) {
        const replacement: CompanyOffer = {
          id: makeLocalId('offer'),
          companyId: offer.companyId,
          ownerId: 'demo-user',
          title: updated.title,
          category: updated.category,
          description: updated.description,
          minOrderText: updated.minOrderText || undefined,
          minOrderValue: updated.minOrderValue ?? undefined,
          minOrderUnit: updated.minOrderUnit || undefined,
          capacityValue: updated.capacityValue ?? undefined,
          capacityUnit: updated.capacityUnit || undefined,
          priceMin: updated.priceMin ?? undefined,
          priceMax: updated.priceMax ?? undefined,
          priceUnit: updated.priceUnit || undefined,
          regionsServed: regions,
          source: 'firestore',
        };
        setDemoState((prev) => ({ ...prev, offers: [replacement, ...prev.offers] }));
      } else {
        await addOfferToFirestore({
          companyId: offer.companyId,
          title: updated.title,
          category: updated.category,
          description: updated.description,
          minOrderText: updated.minOrderText,
          minOrderValue: updated.minOrderValue,
          minOrderUnit: updated.minOrderUnit,
          capacityValue: updated.capacityValue,
          capacityUnit: updated.capacityUnit,
          priceMin: updated.priceMin,
          priceMax: updated.priceMax,
          priceUnit: updated.priceUnit,
          regionsServed: regions,
        });
      }
    } else if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offer.id
            ? {
                ...o,
                title: updated.title,
                category: updated.category,
                description: updated.description,
                minOrderText: updated.minOrderText || undefined,
                minOrderValue: updated.minOrderValue ?? undefined,
                minOrderUnit: updated.minOrderUnit || undefined,
                capacityValue: updated.capacityValue ?? undefined,
                capacityUnit: updated.capacityUnit || undefined,
                priceMin: updated.priceMin ?? undefined,
                priceMax: updated.priceMax ?? undefined,
                priceUnit: updated.priceUnit || undefined,
                regionsServed: regions,
              }
            : o
        ),
      }));
    } else {
      await updateOfferInFirestore(offer.id, { ...updated, regionsServed: regions });
    }
    showToast(`Updated offer "${updated.title}" and recalculated matches.`);
  };

  const handleDeleteNeed = async (need: CompanyNeed) => {
    if (need.source === 'seed') {
      setHiddenSeeds((prev) => ({
        ...prev,
        needs: prev.needs.includes(need.id) ? prev.needs : [...prev.needs, need.id],
      }));
    } else if (isDemoMode) {
      setDemoState((prev) => ({ ...prev, needs: prev.needs.filter((n) => n.id !== need.id) }));
    } else {
      await deleteNeedFromFirestore(need.id);
    }
    showToast(`Removed requirement "${need.title}" and refreshed matches.`);
  };

  const handleDeleteOffer = async (offer: CompanyOffer) => {
    if (offer.source === 'seed') {
      setHiddenSeeds((prev) => ({
        ...prev,
        offers: prev.offers.includes(offer.id) ? prev.offers : [...prev.offers, offer.id],
      }));
    } else if (isDemoMode) {
      setDemoState((prev) => ({ ...prev, offers: prev.offers.filter((o) => o.id !== offer.id) }));
    } else {
      await deleteOfferFromFirestore(offer.id);
    }
    showToast(`Removed offer "${offer.title}" and refreshed matches.`);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#E8ECF1] flex items-center justify-center">
        <div className="text-sm text-[#475569]">Loading DealFlow workspace...</div>
      </div>
    );
  }

  if (!user && !isDemoMode) {
    return (
      <AuthGate
        onSignInWithGoogle={handleSignInWithGoogle}
        onContinueAsDemo={handleContinueAsDemo}
        loading={authLoading}
        error={authError}
      />
    );
  }

  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'matches',
      label: 'Discover Matches',
      icon: Compass,
      badge: matchOutput.qualifiedMatches.length,
    },
    { id: 'profile', label: 'Company Profile', icon: Building2 },
    {
      id: 'requests',
      label: 'Connection Requests',
      icon: Mail,
      badge: pendingIncomingCount > 0 ? pendingIncomingCount : undefined,
    },
  ];

  const viewTitles: Record<ActiveView, string> = {
    dashboard: 'Dashboard',
    matches: 'Discover Matches',
    profile: 'Company Profile',
    requests: 'Connection Requests',
  };

  return (
    <div className="min-h-[100dvh] bg-[#E8ECF1] text-[#0F172A] flex overflow-x-clip">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0F172A]/30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (256px, fixed on desktop so right content scrolls independently) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 h-[100dvh] max-h-[100dvh] w-64 max-w-[85vw] bg-white border-r border-[#CBD5E1] flex flex-col justify-between transition-transform duration-150 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto overscroll-contain flex-1">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className="text-lg font-bold tracking-tight text-[#0F172A] font-display cursor-pointer"
            >
              DealFlow
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex flex-col gap-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge != null && (
                    <span className="text-xs tabular-nums-mono text-[#64748B]">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Instant Demo Persona Switcher */}
          <div className="pt-5 border-t border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Active Company Perspective</span>
            </div>
            <div className="space-y-1">
              {switcherCompanies.map((company) => {
                const selected = company.id === activeCompany.id;
                const incomingForCo = requests.filter(
                  (r) => r.receiverCompanyId === company.id && r.status === 'pending'
                ).length;
                return (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() => {
                      setActiveCompanyId(company.id);
                      setInspectedMatch(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                        : 'bg-white border-transparent text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{company.name}</span>
                      {incomingForCo > 0 && (
                        <span className="text-[11px] font-semibold text-[#1D4ED8] tabular-nums-mono shrink-0">
                          {incomingForCo} new
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                      {company.city} · {company.industry}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Account Footer */}
        <div className="p-4 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0F172A] truncate">
              {user ? user.displayName || 'Workspace Member' : 'Demo User'}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">
              {user ? user.email : 'Local demo session'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title={user ? 'Sign out' : 'Exit demo mode'}
            className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col lg:pl-64 overflow-x-clip">
        {/* Top Bar Contract: Breadcrumb on Left, Single Action on Right */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-[#CBD5E1] px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-6 shadow-2xs">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] rounded-lg shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-[#64748B] truncate">{activeCompany.name}</span>
              <span className="text-[#CBD5E1] shrink-0" aria-hidden="true">/</span>
              <span className="font-semibold text-[#0F172A] whitespace-nowrap shrink-0">
                {viewTitles[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveView(activeView === 'profile' ? 'matches' : 'profile')}
            className="inline-flex items-center justify-center px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] border border-[#1D4ED8] rounded-lg shadow-sm hover:bg-[#1E40AF] hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-95 active:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 focus-visible:ring-offset-1 transition-all duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeView === 'profile' ? 'View Matches' : 'Add Need or Offer'}
          </button>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {activeView === 'dashboard' && (
            <DashboardView
              activeCompany={activeCompany}
              totalNetworkCompanies={allCompanies.length}
              matchOutput={matchOutput}
              incomingCount={incomingRequests.length}
              outgoingCount={outgoingRequests.length}
              findExistingRequest={findExistingRequest}
              onInspectMatch={setInspectedMatch}
              onConnectMatch={setConnectingMatch}
              onSaveIntake={handleSaveIntake}
              onNavigate={(view, presetTab) => {
                if (presetTab) {
                  setFilters((prev) => ({ ...prev, tab: presetTab }));
                }
                setActiveView(view);
              }}
            />
          )}

          {activeView === 'matches' && (
            <DiscoverMatchesView
              activeCompany={activeCompany}
              matchOutput={matchOutput}
              filters={filters}
              onChangeFilters={setFilters}
              findExistingRequest={findExistingRequest}
              onInspectMatch={setInspectedMatch}
              onConnectMatch={setConnectingMatch}
            />
          )}

          {activeView === 'profile' && (
            <CompanyProfileView
              activeCompany={activeCompany}
              onSaveIntake={handleSaveIntake}
              onUpdateNeed={handleUpdateNeed}
              onUpdateOffer={handleUpdateOffer}
              onDeleteNeed={handleDeleteNeed}
              onDeleteOffer={handleDeleteOffer}
              onCreateCompany={async (input) => {
                await handleCreateCompany(input);
              }}
              onUpdateCompany={handleUpdateCompany}
            />
          )}

          {activeView === 'requests' && (
            <ConnectionRequestsView
              activeCompany={activeCompany}
              incomingRequests={incomingRequests}
              outgoingRequests={outgoingRequests}
              onRespond={handleRespondRequest}
              onSwitchPersona={(companyId) => setActiveCompanyId(companyId)}
            />
          )}
        </main>
      </div>

      {/* Match Explanation Side Drawer */}
      <MatchDetailDrawer
        match={inspectedMatch}
        existingRequest={inspectedMatch ? findExistingRequest(inspectedMatch) : undefined}
        onClose={() => setInspectedMatch(null)}
        onConnect={(match) => {
          setInspectedMatch(null);
          setConnectingMatch(match);
        }}
      />

      {/* Connection Request Modal */}
      <ConnectionModal
        match={connectingMatch}
        onClose={() => setConnectingMatch(null)}
        onSend={handleSendConnection}
      />

      {/* First-Time Registration Guided Onboarding Wizard */}
      <OnboardingWizardModal
        open={onboardingOpen}
        userDisplayName={user?.displayName ?? null}
        userEmail={user?.email ?? null}
        onCreateCompany={handleCreateCompany}
        onSaveFirstListing={(payload, companyId, companyState) =>
          handleSaveIntake(payload, companyId, companyState)
        }
        onComplete={handleCompleteOnboarding}
        onSkip={handleDismissOnboarding}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 sm:max-w-md bg-[#0F172A] text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-4 text-xs">
          <span className="leading-relaxed">{toast.message}</span>
          <div className="flex items-center gap-3 shrink-0">
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                className="font-semibold text-[#93C5FD] hover:text-white underline whitespace-nowrap cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DealFlowWorkspace />
    </ErrorBoundary>
  );
}
