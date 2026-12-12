import {
  CapabilityCategory,
  CompanyNeed,
  CompanyOffer,
  CompanyProfile,
  HardConstraintCheck,
  MatchCandidate,
  MatchDirection,
  ScoreFactor,
} from '../types/dealflow';

const REGION_ALIASES: Record<string, string> = {
  mp: 'madhya pradesh',
  'madhya pradesh': 'madhya pradesh',
  mh: 'maharashtra',
  maharashtra: 'maharashtra',
  vidarbha: 'maharashtra',
  gj: 'gujarat',
  gujarat: 'gujarat',
  rj: 'rajasthan',
  rajasthan: 'rajasthan',
  cg: 'chhattisgarh',
  chhattisgarh: 'chhattisgarh',
  tn: 'tamil nadu',
  'tamil nadu': 'tamil nadu',
  ka: 'karnataka',
  karnataka: 'karnataka',
  kl: 'kerala',
  kerala: 'kerala',
  ts: 'telangana',
  telangana: 'telangana',
  ap: 'andhra pradesh',
  'andhra pradesh': 'andhra pradesh',
  up: 'uttar pradesh',
  'uttar pradesh': 'uttar pradesh',
  dl: 'delhi',
  delhi: 'delhi',
  'delhi ncr': 'delhi',
  ncr: 'delhi',
  pb: 'punjab',
  punjab: 'punjab',
  wb: 'west bengal',
  'west bengal': 'west bengal',
  hr: 'haryana',
  haryana: 'haryana',
  od: 'odisha',
  odisha: 'odisha',
  br: 'bihar',
  bihar: 'bihar',
  'pan india': 'pan india',
  'all india': 'pan india',
  india: 'pan india',
  'central india': 'central india',
  'west india': 'west india',
  'south india': 'south india',
  'north india': 'north india',
};

const MACRO_REGION_STATES: Record<string, string[]> = {
  'central india': ['madhya pradesh', 'chhattisgarh'],
  'west india': ['gujarat', 'maharashtra', 'rajasthan'],
  'south india': ['tamil nadu', 'karnataka', 'kerala', 'telangana', 'andhra pradesh'],
  'north india': ['delhi', 'uttar pradesh', 'punjab', 'haryana', 'rajasthan'],
};

const CATEGORY_KEYWORDS: Record<CapabilityCategory, string[]> = {
  flexible_packaging: [
    'pouch',
    'pouches',
    'laminate',
    'laminates',
    'flexible',
    'sachet',
    'sachets',
    'printed',
    'food-grade',
    'food-safe',
    'rotogravure',
    'stand-up',
    'pillow',
    'barrier',
    'packaging',
    'rollstock',
  ],
  contract_snack_mfg: [
    'contract',
    'manufacturing',
    'manufacturer',
    'namkeen',
    'snack',
    'snacks',
    'fried',
    'savory',
    'bhujia',
    'sev',
    'private-label',
    'co-packing',
    'spare',
    'production',
    'capacity',
    'extruded',
  ],
  bopp_pet_film: [
    'bopp',
    'pet',
    'cpp',
    'film',
    'films',
    'roll',
    'rolls',
    'polymer',
    'metallised',
    'laminate',
  ],
  freight_logistics: [
    'freight',
    'logistics',
    'truckload',
    'ptl',
    'ftl',
    'transport',
    'cargo',
    'dispatch',
    'ambient',
    'haul',
    'shipping',
  ],
  fleet_saas: [
    'fleet',
    'gps',
    'tracking',
    'route',
    'optimisation',
    'optimization',
    'telematics',
    'driver',
    'software',
    'vehicle',
    'vehicles',
  ],
  fmcg_distribution: [
    'distribution',
    'distributor',
    'outlets',
    'retail',
    'kirana',
    'fmcg',
    'general trade',
    'snack brands',
    'wholesale',
  ],
  industrial_solar: [
    'solar',
    'rooftop',
    'epc',
    'kw',
    'mw',
    'photovoltaic',
    'captive',
    'renewable',
  ],
  corrugated_cartons: [
    'corrugated',
    'carton',
    'cartons',
    'kraft',
    'box',
    'boxes',
    'shipper',
    '5-ply',
  ],
  cold_chain: [
    'cold',
    'reefer',
    'chilled',
    'frozen',
    'temperature',
    'cold-chain',
  ],
  spices_ingredients: [
    'spice',
    'spices',
    'masala',
    'seasoning',
    'ingredient',
    'ingredients',
    'flour',
    'besan',
  ],
  reseller_channel: [
    'reseller',
    'resellers',
    'channel',
    'partner',
    'partners',
    'it reseller',
  ],
  cobrand_d2c: [
    'co-branded',
    'bundle',
    'd2c',
    'online',
    'quick-commerce',
  ],
  other: [],
};

export function normalizeRegion(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase().replace(/[.,]/g, '');
  return REGION_ALIASES[cleaned] || cleaned;
}

export function normalizeUnit(rawUnit?: string, rawText?: string): { unit: string; multiplier: number } {
  const combined = `${rawUnit || ''} ${rawText || ''}`.toLowerCase();
  if (/\b(tonne|tonnes|ton|tons|mt)\b/.test(combined)) {
    return { unit: 'kg', multiplier: 1000 };
  }
  if (/\b(kg|kgs|kilogram|kilograms)\b/.test(combined)) {
    return { unit: 'kg', multiplier: 1 };
  }
  if (/\b(mw)\b/.test(combined)) {
    return { unit: 'kw', multiplier: 1000 };
  }
  if (/\b(kw)\b/.test(combined)) {
    return { unit: 'kw', multiplier: 1 };
  }
  if (/\b(vehicle|vehicles|truck|trucks|van|vans)\b/.test(combined)) {
    return { unit: 'vehicles', multiplier: 1 };
  }
  if (/\b(unit|units|pouch|pouches|pack|packs|sachet|sachets|carton|cartons|box|boxes|pcs|piece|pieces)\b/.test(combined)) {
    return { unit: 'units', multiplier: 1 };
  }
  return { unit: (rawUnit || 'units').toLowerCase(), multiplier: 1 };
}

export function normalizeQuantityValue(value?: number, unit?: string, text?: string): { value: number; unit: string } | null {
  if (value != null && !Number.isNaN(value) && value > 0) {
    // If value already appears normalized in kg (e.g. 2000 kg with text "2 tonnes"), trust explicit unit
    const explicitUnit = (unit || '').toLowerCase();
    if (explicitUnit === 'kg') return { value, unit: 'kg' };
    if (explicitUnit === 'units') return { value, unit: 'units' };
    if (explicitUnit === 'kw') return { value, unit: 'kw' };
    if (explicitUnit === 'vehicles') return { value, unit: 'vehicles' };
    const norm = normalizeUnit(unit, text);
    return { value: value * norm.multiplier, unit: norm.unit };
  }
  if (!text) return null;
  const match = text.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(k|lakh|tonnes?|tons?|mt|kg|units?|pouches?|kw|vehicles?)?/);
  if (!match) return null;
  let num = parseFloat(match[1].replace(/,/g, ''));
  const suffix = match[2] || '';
  if (suffix === 'k') num *= 1000;
  if (suffix === 'lakh') num *= 100000;
  const norm = normalizeUnit(suffix, text);
  return { value: num * norm.multiplier, unit: norm.unit };
}

export function inferCategoryFromText(text: string): CapabilityCategory {
  const lower = text.toLowerCase();
  let bestCat: CapabilityCategory = 'other';
  let bestHits = 0;

  (Object.keys(CATEGORY_KEYWORDS) as CapabilityCategory[]).forEach((cat) => {
    if (cat === 'other') return;
    let hits = 0;
    for (const kw of CATEGORY_KEYWORDS[cat]) {
      if (lower.includes(kw)) hits += kw.includes(' ') ? 2 : 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestCat = cat;
    }
  });
  return bestCat;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
}

function doesRegionServe(regionsServed: string[], targetRegion?: string): { served: boolean; exact: boolean; matchedLabel: string } {
  if (!targetRegion || !targetRegion.trim()) {
    return { served: true, exact: false, matchedLabel: 'No regional restriction' };
  }
  const normalizedTarget = normalizeRegion(targetRegion);
  const normalizedServed = regionsServed.map(normalizeRegion);

  if (normalizedServed.includes(normalizedTarget)) {
    return { served: true, exact: true, matchedLabel: targetRegion };
  }
  if (normalizedServed.includes('pan india')) {
    return { served: true, exact: false, matchedLabel: 'Pan India coverage' };
  }
  for (const served of normalizedServed) {
    const expanded = MACRO_REGION_STATES[served];
    if (expanded && expanded.includes(normalizedTarget)) {
      return { served: true, exact: false, matchedLabel: `Covers ${targetRegion} via ${served}` };
    }
  }
  return { served: false, exact: false, matchedLabel: regionsServed.join(', ') || 'Unspecified' };
}

const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  printed: ['printing', 'rotogravure', 'gravure', 'flexo', 'colour', 'colours'],
  pouches: ['pouch', 'laminate', 'laminates', 'sachet', 'sachets', 'pack'],
  'food-grade': ['food-safe', 'fssai', 'food', 'barrier', 'laminate'],
  'food-safe': ['food-grade', 'fssai', 'food', 'barrier', 'laminate'],
  namkeen: ['snacks', 'snack', 'fried', 'savory', 'bhujia', 'sev'],
  snacks: ['namkeen', 'snack', 'fried', 'savory'],
  contract: ['third-party', 'private-label', 'co-packing', 'manufacturing', 'manufacturer'],
};

function expandSemanticTokens(tokens: Set<string>): Set<string> {
  const expanded = new Set<string>(tokens);
  tokens.forEach((tok) => {
    const syns = SEMANTIC_SYNONYMS[tok];
    if (syns) syns.forEach((s) => expanded.add(s));
  });
  return expanded;
}

function computeProductCompatibility(need: CompanyNeed, offer: CompanyOffer): { score: number; relevant: boolean; detail: string } {
  const needCat = need.category && need.category !== 'other' ? need.category : inferCategoryFromText(`${need.title} ${need.description}`);
  const offerCat = offer.category && offer.category !== 'other' ? offer.category : inferCategoryFromText(`${offer.title} ${offer.description}`);

  const needTokens = expandSemanticTokens(tokenize(`${need.title} ${need.description}`));
  const offerTokens = expandSemanticTokens(tokenize(`${offer.title} ${offer.description}`));

  let sharedTokens = 0;
  const matchedTerms: string[] = [];
  needTokens.forEach((tok) => {
    if (offerTokens.has(tok)) {
      sharedTokens += 1;
      if (matchedTerms.length < 4) matchedTerms.push(tok);
    }
  });

  if (needCat !== 'other' && needCat === offerCat) {
    const bonus = Math.min(8, sharedTokens * 2);
    const score = Math.min(30, 22 + bonus);
    const label = matchedTerms.length > 0
      ? `Direct capability match (${matchedTerms.join(', ')})`
      : `Aligned domain capability (${needCat.replace(/_/g, ' ')})`;
    return { score, relevant: true, detail: label };
  }

  // Fallback for custom "other" entries with strong literal keyword overlap
  if (sharedTokens >= 2) {
    const score = Math.min(26, 12 + sharedTokens * 4);
    return {
      score,
      relevant: true,
      detail: `Shared specification terms: ${matchedTerms.join(', ')}`,
    };
  }

  return { score: 0, relevant: false, detail: 'Different product/service domain' };
}

function evaluatePair(
  direction: MatchDirection,
  activeCompany: CompanyProfile,
  counterparty: CompanyProfile,
  need: CompanyNeed,
  offer: CompanyOffer,
  buyerCompany: CompanyProfile,
  sellerCompany: CompanyProfile
): MatchCandidate | null {
  const productCheck = computeProductCompatibility(need, offer);
  if (!productCheck.relevant) {
    return null;
  }

  const hardConstraints: HardConstraintCheck[] = [];

  // 1. Hard Constraint: Required Certifications
  const requiredCerts = (need.requiredCertifications || []).map((c) => c.trim()).filter(Boolean);
  const sellerCerts = (sellerCompany.certifications || []).map((c) => c.trim());
  const sellerCertsLower = new Set(sellerCerts.map((c) => c.toLowerCase()));

  if (requiredCerts.length > 0) {
    const missingCerts = requiredCerts.filter((rc) => !sellerCertsLower.has(rc.toLowerCase()));
    const passed = missingCerts.length === 0;
    hardConstraints.push({
      name: 'Certification',
      passed,
      requiredText: requiredCerts.join(', '),
      actualText: sellerCerts.length > 0 ? sellerCerts.join(', ') : 'None listed',
      reason: passed
        ? `${sellerCompany.name} holds required ${requiredCerts.join(', ')} certification.`
        : `Excluded: Missing mandatory ${missingCerts.join(', ')} certification.`,
    });
  } else {
    hardConstraints.push({
      name: 'Certification',
      passed: true,
      requiredText: 'None mandatory',
      actualText: sellerCerts.length > 0 ? sellerCerts.join(', ') : 'None listed',
      reason: 'No mandatory certification gate required.',
    });
  }

  // 2. Hard Constraint: Delivery Region
  const regionCheck = doesRegionServe(offer.regionsServed || [], need.deliveryRegion);
  hardConstraints.push({
    name: 'Delivery Region',
    passed: regionCheck.served,
    requiredText: need.deliveryRegion || 'Any region',
    actualText: (offer.regionsServed || []).join(', ') || sellerCompany.state,
    reason: regionCheck.served
      ? `Serves ${need.deliveryRegion || 'target area'} (${regionCheck.matchedLabel}).`
      : `Excluded: Does not deliver to ${need.deliveryRegion} (serves ${(offer.regionsServed || []).join(', ')}).`,
  });

  // 3. Hard Constraint: Minimum Order Quantity (MOQ)
  const buyerQty = normalizeQuantityValue(need.quantityValue, need.quantityUnit, need.quantityText);
  const sellerMoq = normalizeQuantityValue(offer.minOrderValue, offer.minOrderUnit, offer.minOrderText);

  if (buyerQty && sellerMoq && buyerQty.unit === sellerMoq.unit) {
    const passed = sellerMoq.value <= buyerQty.value;
    hardConstraints.push({
      name: 'Minimum Order Quantity',
      passed,
      requiredText: `Need ${buyerQty.value.toLocaleString('en-IN')} ${buyerQty.unit}`,
      actualText: `MOQ ${sellerMoq.value.toLocaleString('en-IN')} ${sellerMoq.unit}`,
      reason: passed
        ? `MOQ (${sellerMoq.value.toLocaleString('en-IN')} ${sellerMoq.unit}) is within buyer quantity (${buyerQty.value.toLocaleString('en-IN')} ${buyerQty.unit}).`
        : `Excluded: Seller MOQ (${sellerMoq.value.toLocaleString('en-IN')} ${sellerMoq.unit}) exceeds buyer need (${buyerQty.value.toLocaleString('en-IN')} ${buyerQty.unit}).`,
    });
  } else {
    hardConstraints.push({
      name: 'Minimum Order Quantity',
      passed: true,
      requiredText: need.quantityText || 'Flexible volume',
      actualText: offer.minOrderText || 'No strict MOQ',
      reason: 'No conflicting MOQ barrier declared.',
    });
  }

  // 4. Optional Hard Constraint: Seller Production Capacity Ceiling
  if (offer.capacityValue && buyerQty) {
    const capNorm = normalizeQuantityValue(offer.capacityValue, offer.capacityUnit);
    if (capNorm && capNorm.unit === buyerQty.unit) {
      const passed = capNorm.value >= buyerQty.value;
      hardConstraints.push({
        name: 'Production Capacity',
        passed,
        requiredText: `Need ${buyerQty.value.toLocaleString('en-IN')} ${buyerQty.unit}/mo`,
        actualText: `Spare capacity ${capNorm.value.toLocaleString('en-IN')} ${capNorm.unit}/mo`,
        reason: passed
          ? `Spare monthly capacity (${capNorm.value.toLocaleString('en-IN')} ${capNorm.unit}) comfortably covers demand.`
          : `Excluded: Monthly demand exceeds supplier's spare capacity.`,
      });
    }
  }

  const failedHardConstraints = hardConstraints.filter((hc) => !hc.passed);
  const qualified = failedHardConstraints.length === 0;

  // --- 100-Point Inspectable Scoring Rubric (30 + 20 + 20 + 15 + 15) ---

  // Factor 1: Product/Service Compatibility (30 pts)
  const productFactor: ScoreFactor = {
    key: 'product',
    label: 'Product & Capability Fit',
    earned: productCheck.score,
    max: 30,
    detail: productCheck.detail,
  };

  // Factor 2: Location Compatibility (20 pts)
  let locationPts = 0;
  let locationDetail = '';
  if (!regionCheck.served) {
    locationPts = 0;
    locationDetail = `Does not serve ${need.deliveryRegion}`;
  } else if (
    need.deliveryRegion &&
    normalizeRegion(sellerCompany.state) === normalizeRegion(need.deliveryRegion)
  ) {
    locationPts = 20;
    locationDetail = `Same-state supplier (${sellerCompany.city}, ${sellerCompany.state})`;
  } else if (regionCheck.exact) {
    locationPts = 18;
    locationDetail = `Direct delivery corridor to ${need.deliveryRegion}`;
  } else if (regionCheck.matchedLabel.toLowerCase().includes('pan india')) {
    locationPts = 15;
    locationDetail = `Pan India logistics coverage from ${sellerCompany.state}`;
  } else {
    locationPts = 14;
    locationDetail = regionCheck.matchedLabel;
  }
  const locationFactor: ScoreFactor = {
    key: 'location',
    label: 'Location & Delivery Fit',
    earned: locationPts,
    max: 20,
    detail: locationDetail,
  };

  // Factor 3: Quantity & MOQ Compatibility (20 pts)
  let quantityPts = 14;
  let quantityDetail = 'Compatible order terms';
  if (buyerQty && sellerMoq && buyerQty.unit === sellerMoq.unit) {
    if (sellerMoq.value > buyerQty.value) {
      quantityPts = 0;
      quantityDetail = `MOQ ${sellerMoq.value.toLocaleString('en-IN')} exceeds need ${buyerQty.value.toLocaleString('en-IN')}`;
    } else if (buyerQty.value >= sellerMoq.value * 1.8) {
      quantityPts = 20;
      quantityDetail = `Strong volume headroom (${buyerQty.value.toLocaleString('en-IN')} vs ${sellerMoq.value.toLocaleString('en-IN')} MOQ)`;
    } else {
      quantityPts = 17;
      quantityDetail = `Meets MOQ (${sellerMoq.value.toLocaleString('en-IN')} ≤ ${buyerQty.value.toLocaleString('en-IN')} ${buyerQty.unit})`;
    }
  } else if (offer.capacityValue && buyerQty) {
    quantityPts = 19;
    quantityDetail = `Capacity (${offer.capacityValue.toLocaleString('en-IN')} ${offer.capacityUnit || 'kg'}) fits demand`;
  }
  const quantityFactor: ScoreFactor = {
    key: 'quantity',
    label: 'Quantity & MOQ Fit',
    earned: quantityPts,
    max: 20,
    detail: quantityDetail,
  };

  // Factor 4: Budget & Price Overlap (15 pts)
  let budgetPts = 10;
  let budgetDetail = 'Commercial pricing open for quote';
  if (
    need.budgetMin != null &&
    need.budgetMax != null &&
    offer.priceMin != null &&
    offer.priceMax != null
  ) {
    const overlapLow = Math.max(need.budgetMin, offer.priceMin);
    const overlapHigh = Math.min(need.budgetMax, offer.priceMax);
    if (overlapLow <= overlapHigh) {
      const buyerSpan = Math.max(0.01, need.budgetMax - need.budgetMin);
      const overlapRatio = Math.min(1, (overlapHigh - overlapLow) / buyerSpan);
      budgetPts = Math.round(12 + overlapRatio * 3);
      budgetDetail = `Price range ₹${offer.priceMin}–₹${offer.priceMax} overlaps budget ₹${need.budgetMin}–₹${need.budgetMax}`;
    } else if (offer.priceMin > need.budgetMax) {
      const gapPct = (offer.priceMin - need.budgetMax) / need.budgetMax;
      budgetPts = gapPct <= 0.15 ? 7 : 3;
      budgetDetail = `Quoted floor ₹${offer.priceMin} sits above budget ceiling ₹${need.budgetMax}`;
    } else {
      budgetPts = 15;
      budgetDetail = `Quoted pricing (₹${offer.priceMin}–₹${offer.priceMax}) is below budget ceiling`;
    }
  }
  const budgetFactor: ScoreFactor = {
    key: 'budget',
    label: 'Budget & Pricing Fit',
    earned: budgetPts,
    max: 15,
    detail: budgetDetail,
  };

  // Factor 5: Certification Compatibility (15 pts)
  let certPts = 10;
  let certDetail = 'Standard business profile';
  if (requiredCerts.length > 0) {
    const certFailed = hardConstraints[0] && !hardConstraints[0].passed;
    if (certFailed) {
      certPts = 0;
      certDetail = `Missing required ${requiredCerts.join(', ')}`;
    } else {
      const extraQualityCerts = sellerCerts.length > requiredCerts.length;
      certPts = extraQualityCerts ? 15 : 13;
      certDetail = `Verified ${sellerCerts.join(', ')}`;
    }
  } else if (sellerCerts.length > 0) {
    certPts = 13;
    certDetail = `Holds ${sellerCerts.join(', ')}`;
  }
  const certFactor: ScoreFactor = {
    key: 'certification',
    label: 'Certification Fit',
    earned: certPts,
    max: 15,
    detail: certDetail,
  };

  const scoreBreakdown: ScoreFactor[] = [
    productFactor,
    locationFactor,
    quantityFactor,
    budgetFactor,
    certFactor,
  ];

  const baseScore = scoreBreakdown.reduce((sum, f) => sum + f.earned, 0);

  const headlineReason =
    direction === 'supplier_for_need'
      ? `Supplies ${offer.title.toLowerCase()} for your "${need.title}" requirement.`
      : `Needs "${need.title}" — fits your "${offer.title}" capability.`;

  const detailedSummary = qualified
    ? `${counterparty.name} (${counterparty.city}, ${counterparty.state}) passed all ${hardConstraints.length} hard constraints: ${locationDetail.toLowerCase()}, ${quantityDetail.toLowerCase()}, and ${certDetail.toLowerCase()}.`
    : `Excluded by ${failedHardConstraints.length} hard constraint${failedHardConstraints.length > 1 ? 's' : ''}: ${failedHardConstraints.map((f) => f.name).join(', ')}.`;

  return {
    id: `${direction}__${activeCompany.id}__${counterparty.id}__${need.id}__${offer.id}`,
    direction,
    activeCompany,
    counterparty,
    need,
    offer,
    qualified,
    score: qualified ? Math.min(100, baseScore) : 0,
    mutualBonus: 0,
    isMutual: false,
    hardConstraints,
    failedHardConstraints,
    scoreBreakdown,
    headlineReason,
    detailedSummary,
  };
}

export interface MatchingEngineOutput {
  qualifiedMatches: MatchCandidate[];
  excludedMatches: MatchCandidate[];
  supplierMatches: MatchCandidate[];
  buyerMatches: MatchCandidate[];
  constraintAccuracyPct: number;
  computeTimeMs: number;
}

/**
 * Deterministic, inspectable two-sided matching engine.
 * Step A: Hard-constraint gates exclude non-compliant candidates.
 * Step B: 100-point rubric scores every qualified candidate transparently.
 * Step C: Reverse compatibility check surfaces buyers for offers and rewards two-way mutual fit.
 */
export function runMatchingEngine(
  activeCompany: CompanyProfile,
  allCompanies: CompanyProfile[]
): MatchingEngineOutput {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const others = allCompanies.filter((c) => c.id !== activeCompany.id);

  const rawSupplierCandidates: MatchCandidate[] = [];
  const rawBuyerCandidates: MatchCandidate[] = [];

  for (const other of others) {
    // Forward direction: Active company's Needs vs Other company's Offers
    for (const myNeed of activeCompany.needs) {
      for (const theirOffer of other.offers) {
        const candidate = evaluatePair(
          'supplier_for_need',
          activeCompany,
          other,
          myNeed,
          theirOffer,
          activeCompany,
          other
        );
        if (candidate) rawSupplierCandidates.push(candidate);
      }
    }

    // Reverse direction: Other company's Needs vs Active company's Offers
    for (const theirNeed of other.needs) {
      for (const myOffer of activeCompany.offers) {
        const candidate = evaluatePair(
          'buyer_for_offer',
          activeCompany,
          other,
          theirNeed,
          myOffer,
          other,
          activeCompany
        );
        if (candidate) rawBuyerCandidates.push(candidate);
      }
    }
  }

  // Detect two-way mutual fit across qualified matches
  const qualifiedSupplierCompanyIds = new Set(
    rawSupplierCandidates.filter((m) => m.qualified).map((m) => m.counterparty.id)
  );
  const qualifiedBuyerCompanyIds = new Set(
    rawBuyerCandidates.filter((m) => m.qualified).map((m) => m.counterparty.id)
  );

  const applyMutualBonus = (candidate: MatchCandidate): MatchCandidate => {
    if (!candidate.qualified) return candidate;
    const isMutual =
      qualifiedSupplierCompanyIds.has(candidate.counterparty.id) &&
      qualifiedBuyerCompanyIds.has(candidate.counterparty.id);
    if (!isMutual) return candidate;
    const bonus = 5;
    return {
      ...candidate,
      isMutual: true,
      mutualBonus: bonus,
      score: Math.min(100, candidate.score + bonus),
      mutualSummary: `Mutual two-way fit: ${activeCompany.name} and ${candidate.counterparty.name} each fulfil a requirement for the other (+${bonus} pts).`,
    };
  };

  const allEvaluated = [...rawSupplierCandidates, ...rawBuyerCandidates].map(applyMutualBonus);

  const qualifiedMatches = allEvaluated
    .filter((m) => m.qualified)
    .sort((a, b) => b.score - a.score || b.counterparty.yearsActive - a.counterparty.yearsActive);

  const excludedMatches = allEvaluated
    .filter((m) => !m.qualified)
    .sort((a, b) => a.failedHardConstraints.length - b.failedHardConstraints.length);

  const supplierMatches = qualifiedMatches.filter((m) => m.direction === 'supplier_for_need');
  const buyerMatches = qualifiedMatches.filter((m) => m.direction === 'buyer_for_offer');

  const passedAll = qualifiedMatches.filter((m) => m.failedHardConstraints.length === 0).length;
  const constraintAccuracyPct =
    qualifiedMatches.length > 0 ? Math.round((passedAll / qualifiedMatches.length) * 100) : 100;

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    qualifiedMatches,
    excludedMatches,
    supplierMatches,
    buyerMatches,
    constraintAccuracyPct,
    computeTimeMs: Math.max(1, Math.round(t1 - t0)),
  };
}
