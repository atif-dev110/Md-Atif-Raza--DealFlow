export type CapabilityCategory =
  | 'flexible_packaging'
  | 'contract_snack_mfg'
  | 'bopp_pet_film'
  | 'freight_logistics'
  | 'fleet_saas'
  | 'fmcg_distribution'
  | 'industrial_solar'
  | 'corrugated_cartons'
  | 'cold_chain'
  | 'spices_ingredients'
  | 'reseller_channel'
  | 'cobrand_d2c'
  | 'other';

export interface CompanyOffer {
  id: string;
  companyId: string;
  ownerId?: string;
  title: string;
  category: CapabilityCategory;
  description: string;
  minOrderText?: string;
  minOrderValue?: number;
  minOrderUnit?: string;
  capacityValue?: number;
  capacityUnit?: string;
  priceMin?: number;
  priceMax?: number;
  priceUnit?: string;
  regionsServed: string[];
  source: 'seed' | 'firestore';
  createdAt?: string;
}

export interface CompanyNeed {
  id: string;
  companyId: string;
  ownerId?: string;
  title: string;
  category: CapabilityCategory;
  description: string;
  quantityText?: string;
  quantityValue?: number;
  quantityUnit?: string;
  budgetMin?: number;
  budgetMax?: number;
  budgetUnit?: string;
  requiredCertifications: string[];
  deliveryRegion?: string;
  source: 'seed' | 'firestore';
  createdAt?: string;
}

export interface CompanyProfile {
  id: string;
  ownerId?: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  contactSummary: string;
  offers: CompanyOffer[];
  needs: CompanyNeed[];
  source: 'seed' | 'firestore';
  isDemoPersona?: boolean;
}

export type MatchDirection = 'supplier_for_need' | 'buyer_for_offer';

export interface HardConstraintCheck {
  name: 'Certification' | 'Delivery Region' | 'Minimum Order Quantity' | 'Production Capacity';
  passed: boolean;
  requiredText: string;
  actualText: string;
  reason: string;
}

export interface ScoreFactor {
  key: 'product' | 'location' | 'quantity' | 'budget' | 'certification';
  label: string;
  earned: number;
  max: number;
  detail: string;
}

export interface MatchCandidate {
  id: string;
  direction: MatchDirection;
  activeCompany: CompanyProfile;
  counterparty: CompanyProfile;
  need: CompanyNeed;
  offer: CompanyOffer;
  qualified: boolean;
  score: number;
  mutualBonus: number;
  isMutual: boolean;
  mutualSummary?: string;
  hardConstraints: HardConstraintCheck[];
  failedHardConstraints: HardConstraintCheck[];
  scoreBreakdown: ScoreFactor[];
  headlineReason: string;
  detailedSummary: string;
}

export type ConnectionRequestStatus = 'pending' | 'accepted' | 'rejected';

export interface ConnectionRequestRecord {
  id: string;
  senderCompanyId: string;
  senderCompanyName: string;
  senderIndustry: string;
  senderLocation: string;
  receiverCompanyId: string;
  receiverCompanyName: string;
  receiverIndustry: string;
  receiverLocation: string;
  senderUid: string;
  receiverUid: string;
  direction: MatchDirection;
  matchScore: number;
  matchedPairLabel: string;
  matchSummary: string;
  constraintHighlights: string[];
  message: string;
  status: ConnectionRequestStatus;
  sharedContactOnAccept: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ExtractedIntakePayload {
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

export interface MatchFilterState {
  tab: 'all' | 'supplier_for_need' | 'buyer_for_offer' | 'excluded';
  search: string;
  industry: string;
  region: string;
  certification: string;
  companySize: 'all' | 'small' | 'medium' | 'large';
  maxBudgetPerUnit: string;
}
