import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  CapabilityCategory,
  CompanyNeed,
  CompanyOffer,
  CompanyProfile,
  ConnectionRequestRecord,
  ConnectionRequestStatus,
  MatchDirection,
} from '../types/dealflow';

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampStringArray(arr: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const cleaned = arr
    .map((v) => clampString(v, maxItemLen))
    .filter(Boolean);
  return Array.from(new Set(cleaned)).slice(0, maxItems);
}

function toValidId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export interface StoredCompanyDoc {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  contactSummary: string;
  visibility: 'public' | 'private';
}

export function subscribeUserCompanies(
  uid: string,
  onData: (companies: StoredCompanyDoc[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'companies';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: StoredCompanyDoc[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          name: String(data.name || ''),
          industry: String(data.industry || ''),
          city: String(data.city || ''),
          state: String(data.state || ''),
          employees: Number(data.employees || 10),
          yearsActive: Number(data.yearsActive || 1),
          certifications: Array.isArray(data.certifications) ? data.certifications.map(String) : [],
          contactSummary: String(data.contactSummary || ''),
          visibility: data.visibility === 'private' ? 'private' : 'public',
        };
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeUserOffers(
  uid: string,
  onData: (offers: CompanyOffer[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'offers';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: CompanyOffer[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          companyId: String(data.companyId || ''),
          ownerId: String(data.ownerId || uid),
          title: String(data.title || ''),
          category: (data.category || 'other') as CapabilityCategory,
          description: String(data.description || ''),
          minOrderText: data.minOrderText ? String(data.minOrderText) : undefined,
          minOrderValue: typeof data.minOrderValue === 'number' ? data.minOrderValue : undefined,
          minOrderUnit: data.minOrderUnit ? String(data.minOrderUnit) : undefined,
          capacityValue: typeof data.capacityValue === 'number' ? data.capacityValue : undefined,
          capacityUnit: data.capacityUnit ? String(data.capacityUnit) : undefined,
          priceMin: typeof data.priceMin === 'number' ? data.priceMin : undefined,
          priceMax: typeof data.priceMax === 'number' ? data.priceMax : undefined,
          priceUnit: data.priceUnit ? String(data.priceUnit) : undefined,
          regionsServed: Array.isArray(data.regionsServed) ? data.regionsServed.map(String) : [],
          source: 'firestore',
        };
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeUserNeeds(
  uid: string,
  onData: (needs: CompanyNeed[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'needs';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: CompanyNeed[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          companyId: String(data.companyId || ''),
          ownerId: String(data.ownerId || uid),
          title: String(data.title || ''),
          category: (data.category || 'other') as CapabilityCategory,
          description: String(data.description || ''),
          quantityText: data.quantityText ? String(data.quantityText) : undefined,
          quantityValue: typeof data.quantityValue === 'number' ? data.quantityValue : undefined,
          quantityUnit: data.quantityUnit ? String(data.quantityUnit) : undefined,
          budgetMin: typeof data.budgetMin === 'number' ? data.budgetMin : undefined,
          budgetMax: typeof data.budgetMax === 'number' ? data.budgetMax : undefined,
          budgetUnit: data.budgetUnit ? String(data.budgetUnit) : undefined,
          requiredCertifications: Array.isArray(data.requiredCertifications)
            ? data.requiredCertifications.map(String)
            : [],
          deliveryRegion: data.deliveryRegion ? String(data.deliveryRegion) : undefined,
          source: 'firestore',
        };
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeConnectionRequests(
  uid: string,
  onData: (requests: ConnectionRequestRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'connectionRequests';
  const sentQuery = query(collection(db, path), where('senderUid', '==', uid), limit(100));
  const receivedQuery = query(collection(db, path), where('receiverUid', '==', uid), limit(100));

  let sentMap = new Map<string, ConnectionRequestRecord>();
  let receivedMap = new Map<string, ConnectionRequestRecord>();

  const emitMerged = () => {
    const combined = new Map<string, ConnectionRequestRecord>();
    sentMap.forEach((v, k) => combined.set(k, v));
    receivedMap.forEach((v, k) => combined.set(k, v));
    const sorted = Array.from(combined.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
    onData(sorted);
  };

  const mapDoc = (id: string, data: Record<string, unknown>): ConnectionRequestRecord => ({
    id,
    senderCompanyId: String(data.senderCompanyId || ''),
    senderCompanyName: String(data.senderCompanyName || ''),
    senderIndustry: String(data.senderIndustry || ''),
    senderLocation: String(data.senderLocation || ''),
    receiverCompanyId: String(data.receiverCompanyId || ''),
    receiverCompanyName: String(data.receiverCompanyName || ''),
    receiverIndustry: String(data.receiverIndustry || ''),
    receiverLocation: String(data.receiverLocation || ''),
    senderUid: String(data.senderUid || ''),
    receiverUid: String(data.receiverUid || ''),
    direction: (data.direction === 'buyer_for_offer' ? 'buyer_for_offer' : 'supplier_for_need') as MatchDirection,
    matchScore: Number(data.matchScore || 0),
    matchedPairLabel: String(data.matchedPairLabel || ''),
    matchSummary: String(data.matchSummary || ''),
    constraintHighlights: Array.isArray(data.constraintHighlights)
      ? data.constraintHighlights.map(String)
      : [],
    message: String(data.message || ''),
    status: (['pending', 'accepted', 'rejected'].includes(String(data.status))
      ? data.status
      : 'pending') as ConnectionRequestStatus,
    sharedContactOnAccept: String(data.sharedContactOnAccept || ''),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  });

  const unsubSent = onSnapshot(
    sentQuery,
    (snap) => {
      sentMap = new Map();
      snap.docs.forEach((d) => sentMap.set(d.id, mapDoc(d.id, d.data())));
      emitMerged();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );

  const unsubReceived = onSnapshot(
    receivedQuery,
    (snap) => {
      receivedMap = new Map();
      snap.docs.forEach((d) => receivedMap.set(d.id, mapDoc(d.id, d.data())));
      emitMerged();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );

  return () => {
    unsubSent();
    unsubReceived();
  };
}

export async function createCompanyInFirestore(input: {
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  contactSummary: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to create a company profile.');

  const id = toValidId('comp');
  const path = `companies/${id}`;
  const payload = {
    ownerId: uid,
    name: clampString(input.name, 120),
    industry: clampString(input.industry, 80),
    city: clampString(input.city, 60),
    state: clampString(input.state, 60),
    employees: Math.max(1, Math.min(500000, Math.round(Number(input.employees) || 10))),
    yearsActive: Math.max(0, Math.min(200, Math.round(Number(input.yearsActive) || 1))),
    certifications: clampStringArray(input.certifications, 10, 40),
    contactSummary: clampString(input.contactSummary || `${input.city}, ${input.state}`, 220),
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'companies', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCompanyInFirestore(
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
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to update a company profile.');

  const path = `companies/${companyId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId), {
      name: clampString(input.name, 120),
      industry: clampString(input.industry, 80),
      city: clampString(input.city, 60),
      state: clampString(input.state, 60),
      employees: Math.max(1, Math.min(500000, Math.round(Number(input.employees) || 10))),
      yearsActive: Math.max(0, Math.min(200, Math.round(Number(input.yearsActive) || 1))),
      certifications: clampStringArray(input.certifications, 10, 40),
      contactSummary: clampString(input.contactSummary || `${input.city}, ${input.state}`, 220),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addNeedToFirestore(input: {
  companyId: string;
  title: string;
  category: CapabilityCategory;
  description: string;
  quantityText?: string;
  quantityValue?: number | null;
  quantityUnit?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetUnit?: string;
  requiredCertifications: string[];
  deliveryRegion?: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to save a business requirement.');

  const id = toValidId('need');
  const path = `needs/${id}`;
  const payload: Record<string, unknown> = {
    companyId: clampString(input.companyId, 64),
    ownerId: uid,
    title: clampString(input.title, 140),
    category: clampString(input.category || 'other', 40),
    description: clampString(input.description, 600),
    quantityText: clampString(input.quantityText || '', 80),
    quantityUnit: clampString(input.quantityUnit || '', 30),
    budgetUnit: clampString(input.budgetUnit || '', 30),
    requiredCertifications: clampStringArray(input.requiredCertifications, 10, 40),
    deliveryRegion: clampString(input.deliveryRegion || '', 60),
    visibility: 'public',
    createdAt: serverTimestamp(),
  };

  if (typeof input.quantityValue === 'number' && !Number.isNaN(input.quantityValue) && input.quantityValue > 0) {
    payload.quantityValue = input.quantityValue;
  }
  if (typeof input.budgetMin === 'number' && !Number.isNaN(input.budgetMin) && input.budgetMin >= 0) {
    payload.budgetMin = input.budgetMin;
  }
  if (typeof input.budgetMax === 'number' && !Number.isNaN(input.budgetMax) && input.budgetMax >= 0) {
    payload.budgetMax = input.budgetMax;
  }

  try {
    await setDoc(doc(db, 'needs', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addOfferToFirestore(input: {
  companyId: string;
  title: string;
  category: CapabilityCategory;
  description: string;
  minOrderText?: string;
  minOrderValue?: number | null;
  minOrderUnit?: string;
  capacityValue?: number | null;
  capacityUnit?: string;
  priceMin?: number | null;
  priceMax?: number | null;
  priceUnit?: string;
  regionsServed: string[];
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to save a business offer.');

  const id = toValidId('offer');
  const path = `offers/${id}`;
  const payload: Record<string, unknown> = {
    companyId: clampString(input.companyId, 64),
    ownerId: uid,
    title: clampString(input.title, 140),
    category: clampString(input.category || 'other', 40),
    description: clampString(input.description, 600),
    minOrderText: clampString(input.minOrderText || '', 80),
    minOrderUnit: clampString(input.minOrderUnit || '', 30),
    capacityUnit: clampString(input.capacityUnit || '', 30),
    priceUnit: clampString(input.priceUnit || '', 30),
    regionsServed: clampStringArray(input.regionsServed, 10, 60),
    visibility: 'public',
    createdAt: serverTimestamp(),
  };

  if (typeof input.minOrderValue === 'number' && !Number.isNaN(input.minOrderValue) && input.minOrderValue > 0) {
    payload.minOrderValue = input.minOrderValue;
  }
  if (typeof input.capacityValue === 'number' && !Number.isNaN(input.capacityValue) && input.capacityValue > 0) {
    payload.capacityValue = input.capacityValue;
  }
  if (typeof input.priceMin === 'number' && !Number.isNaN(input.priceMin) && input.priceMin >= 0) {
    payload.priceMin = input.priceMin;
  }
  if (typeof input.priceMax === 'number' && !Number.isNaN(input.priceMax) && input.priceMax >= 0) {
    payload.priceMax = input.priceMax;
  }

  try {
    await setDoc(doc(db, 'offers', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNeedInFirestore(
  needId: string,
  input: {
    title: string;
    category: CapabilityCategory;
    description: string;
    quantityText?: string;
    quantityValue?: number | null;
    quantityUnit?: string;
    budgetMin?: number | null;
    budgetMax?: number | null;
    budgetUnit?: string;
    requiredCertifications: string[];
    deliveryRegion?: string;
  }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to update a business requirement.');

  const path = `needs/${needId}`;
  const payload: Record<string, unknown> = {
    title: clampString(input.title, 140),
    category: clampString(input.category || 'other', 40),
    description: clampString(input.description, 600),
    quantityText: clampString(input.quantityText || '', 80),
    quantityUnit: clampString(input.quantityUnit || '', 30),
    budgetUnit: clampString(input.budgetUnit || '', 30),
    requiredCertifications: clampStringArray(input.requiredCertifications, 10, 40),
    deliveryRegion: clampString(input.deliveryRegion || '', 60),
    quantityValue:
      typeof input.quantityValue === 'number' && !Number.isNaN(input.quantityValue) && input.quantityValue > 0
        ? input.quantityValue
        : deleteField(),
    budgetMin:
      typeof input.budgetMin === 'number' && !Number.isNaN(input.budgetMin) && input.budgetMin >= 0
        ? input.budgetMin
        : deleteField(),
    budgetMax:
      typeof input.budgetMax === 'number' && !Number.isNaN(input.budgetMax) && input.budgetMax >= 0
        ? input.budgetMax
        : deleteField(),
  };

  try {
    await updateDoc(doc(db, 'needs', needId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOfferInFirestore(
  offerId: string,
  input: {
    title: string;
    category: CapabilityCategory;
    description: string;
    minOrderText?: string;
    minOrderValue?: number | null;
    minOrderUnit?: string;
    capacityValue?: number | null;
    capacityUnit?: string;
    priceMin?: number | null;
    priceMax?: number | null;
    priceUnit?: string;
    regionsServed: string[];
  }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to update a business offer.');

  const path = `offers/${offerId}`;
  const payload: Record<string, unknown> = {
    title: clampString(input.title, 140),
    category: clampString(input.category || 'other', 40),
    description: clampString(input.description, 600),
    minOrderText: clampString(input.minOrderText || '', 80),
    minOrderUnit: clampString(input.minOrderUnit || '', 30),
    capacityUnit: clampString(input.capacityUnit || '', 30),
    priceUnit: clampString(input.priceUnit || '', 30),
    regionsServed: clampStringArray(input.regionsServed, 10, 60),
    minOrderValue:
      typeof input.minOrderValue === 'number' && !Number.isNaN(input.minOrderValue) && input.minOrderValue > 0
        ? input.minOrderValue
        : deleteField(),
    capacityValue:
      typeof input.capacityValue === 'number' && !Number.isNaN(input.capacityValue) && input.capacityValue > 0
        ? input.capacityValue
        : deleteField(),
    priceMin:
      typeof input.priceMin === 'number' && !Number.isNaN(input.priceMin) && input.priceMin >= 0
        ? input.priceMin
        : deleteField(),
    priceMax:
      typeof input.priceMax === 'number' && !Number.isNaN(input.priceMax) && input.priceMax >= 0
        ? input.priceMax
        : deleteField(),
  };

  try {
    await updateDoc(doc(db, 'offers', offerId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNeedFromFirestore(needId: string): Promise<void> {
  const path = `needs/${needId}`;
  try {
    await deleteDoc(doc(db, 'needs', needId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteOfferFromFirestore(offerId: string): Promise<void> {
  const path = `offers/${offerId}`;
  try {
    await deleteDoc(doc(db, 'offers', offerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendConnectionRequestToFirestore(input: {
  sender: CompanyProfile;
  receiver: CompanyProfile;
  direction: MatchDirection;
  matchScore: number;
  matchedPairLabel: string;
  matchSummary: string;
  constraintHighlights: string[];
  message: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to send a connection request.');

  const id = toValidId('req');
  const path = `connectionRequests/${id}`;
  // For seed/demo companies, assign receiverUid to the signed-in user so persona switching can receive & accept the live Firestore request seamlessly.
  const receiverUid = input.receiver.ownerId || uid;

  const payload = {
    senderCompanyId: clampString(input.sender.id, 64),
    senderCompanyName: clampString(input.sender.name, 120),
    senderIndustry: clampString(input.sender.industry, 80),
    senderLocation: clampString(`${input.sender.city}, ${input.sender.state}`, 120),
    receiverCompanyId: clampString(input.receiver.id, 64),
    receiverCompanyName: clampString(input.receiver.name, 120),
    receiverIndustry: clampString(input.receiver.industry, 80),
    receiverLocation: clampString(`${input.receiver.city}, ${input.receiver.state}`, 120),
    senderUid: uid,
    receiverUid: clampString(receiverUid, 128),
    direction: input.direction,
    matchScore: Math.max(0, Math.min(100, Math.round(input.matchScore))),
    matchedPairLabel: clampString(input.matchedPairLabel, 200),
    matchSummary: clampString(input.matchSummary, 400),
    constraintHighlights: clampStringArray(input.constraintHighlights, 6, 120),
    message: clampString(input.message, 1200),
    status: 'pending',
    sharedContactOnAccept: clampString(input.receiver.contactSummary, 220),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'connectionRequests', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondToConnectionRequest(
  requestId: string,
  status: 'accepted' | 'rejected'
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to update a connection request.');

  const path = `connectionRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'connectionRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
