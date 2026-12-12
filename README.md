# DealFlow

**Track:** DealFlow
**Team:** ProjectNeil
**Members:** Md Atif Raza (Team Leader)

## What it does

DealFlow is a two-sided B2B matchmaking platform built for Indian SMEs, manufacturers, suppliers, and D2C brands that act as buyers, sellers, and collaborators simultaneously. Businesses describe what they need or offer in plain language, and DealFlow extracts structured commercial terms, strictly enforces hard constraints (certifications, delivery regions, MOQ, and capacity), and returns ranked, fully inspectable matches with AI-drafted introductions so matches turn into real commercial conversations.

## Demo

- Live link or run instructions: See **How to run** below (or deploy via `npm run build && npm start` on port `3000`).
- Video (optional): <Add demo video link>

## How to run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY inside .env

# 3. Start the full-stack dev server (Express API + Vite SPA on port 3000)
npm run dev
```

For a production build:

```bash
npm run build
npm start
```

Required environment variables (names only, no values):

- `GEMINI_API_KEY` (required for plain-language structured intake and AI-drafted introductions)
- `APP_URL` (optional, deployment base URL)
- `PORT` (optional, defaults to `3000`)

> **Note on Auth & Storage:** Google Sign-In and cloud persistence use Firebase Authentication and Firestore configured via `firebase-applet-config.json` and `firestore.rules`. An instant **Demo User** mode is also built into the Sign In modal so evaluators can test the complete workflow locally with zero setup.

## How it works

### Architecture

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS single-page workspace featuring Dashboard, Discover Matches (with multi-facet filters & Excluded audit view), Company Profile (with full create/edit/delete for needs and offers), Connection Requests (Incoming/Outgoing), and an inspectable Match Detail Drawer.
- **Backend API (`server.ts`):** Express server that keeps `GEMINI_API_KEY` strictly server-side and exposes:
  - `POST /api/ai/extract` — Uses Gemini (`gemini-4-hydrogen`) with structured JSON schema output to convert plain-language Indian B2B text into normalized commercial fields (Indian state names, quantities in `units`/`kg`/`kW`/`vehicles`, INR price/budget ranges, certifications, and taxonomy category).
  - `POST /api/ai/intro` — Generates concise, editable first-contact B2B introductions grounded in the exact verified match reasons.
- **Persistence & Security (`src/firebase.ts`, `src/services/dealflowStore.ts`, `firestore.rules`):** Real-time Firestore collections (`companies`, `offers`, `needs`, `connectionRequests`) secured by ESLint-validated, owner-scoped Firestore rules, paired with a local `Demo User` mode stored in `localStorage`.

### Inspectable Two-Sided Matching Engine (`src/engine/matcher.ts`)

Every match is computed deterministically across both directions—**Forward** (`Your Needs → Other Companies' Offers`) and **Reverse** (`Other Companies' Needs → Your Offers`)—in three transparent steps:

1. **Step 1 — Hard-Constraint Exclusion Gates (Pass/Fail before scoring):**
   - **Certification Gate:** Seller must hold all mandatory certifications required by the buyer (e.g., `FSSAI`, `ISO 9001`).
   - **Delivery Region Gate:** Seller's regions served (supporting state aliases like `MP → Madhya Pradesh`, macro-regions like `Central India`, and `Pan India`) must cover the buyer's delivery state.
   - **Minimum Order Quantity (MOQ) Gate:** After unit normalization (`2 tonnes → 2,000 kg`, `20k → 20,000 units`), seller MOQ must be `≤` buyer quantity.
   - **Production Capacity Gate:** When declared, seller monthly spare capacity must be `≥` buyer monthly demand.
   - Any candidate failing one or more gates is **excluded** (score `0`) and logged to the **Excluded** audit tab with exact failure reasons.

2. **Step 2 — 100-Point Inspectable Scoring Rubric (for qualified matches):**
   - **Product & Capability Fit (30 pts):** Category alignment plus semantic synonym expansion that bridges mismatched phrasing (e.g., *"food-safe printed pouches"* ↔ *"flexible laminate pouches, rotogravure printing"*).
   - **Location & Delivery Fit (20 pts):** Same-state suppliers score `20`, direct state corridors score `18`, Pan India coverage scores `15`.
   - **Quantity & MOQ Fit (20 pts):** Rewards comfortable volume headroom over MOQ (`17–20 pts`).
   - **Budget & Pricing Fit (15 pts):** Scores exact INR price/budget overlap (`12–15 pts`).
   - **Certification Fit (15 pts):** Scores required certification compliance (`13 pts`) plus bonus quality certifications (`15 pts`).

3. **Step 3 — Mutual Two-Way Fit Bonus (+5 pts, capped at 100):**
   - When Company A's need fits Company B's offer **and** Company B's need fits Company A's offer, both matches are flagged as **Mutual two-way fit** and receive a `+5 pt` ranking boost.

## Demo scenario coverage

| Step in the track's demo scenario | Done | Notes |
|-----------------------------------|------|-------|
| 1. Sharma Foods signs up and enters pouch requirement + spare capacity in plain language | Yes | Supports Google Sign-In or instant Demo User (`Sharma Foods`) with one-click demo prompts or custom free-text entry in the Plain-Language Structured Intake panel. |
| 2. System builds a structured profile from the text | Yes | `/api/ai/extract` extracts title, category, normalized quantity/MOQ, INR budget/price range, delivery region, and certifications into an editable review form before saving. |
| 3. System returns top matches for the pouch requirement with score and reasons | Yes | **Narmada Flexipack** (Indore, MP) ranks #1 at **99%** with full hard-gate audit and 100-point rubric breakdown; **Coastal Pack Solutions** (Chennai) is automatically excluded on FSSAI, region, and MOQ (`50k > 20k`). |
| 4. System shows at least one company needing contract manufacturing for spare capacity | Yes | **Matched Buyers** surfaces **Malwa Crunch** (Ujjain, MP — needs 2 tonnes/month namkeen) at **98%** reverse fit against Sharma Foods' 8 tonnes/month spare capacity. |
| 5. Sharma Foods sends a connection request with a generated introduction | Yes | Clicking **Connect** calls `/api/ai/intro` to draft a tailored B2B introduction referencing verified fit points; the user can edit or regenerate it before sending. |
| 6. The other company sees the request and the reason for the match | Yes | One-click sidebar persona switcher (or toast shortcut) switches perspective to the receiving company's **Connection Requests → Incoming** tab, displaying the exact match rationale and Accept/Decline actions that reveal shared business contact details upon acceptance. |

## Metric

- **Metric:** Hard-Constraint Accuracy (plus live Match Resolution Speed & Top-Match Verification)
- **Result:** **100%** hard-constraint accuracy (0 non-compliant matches returned in qualified results; 100% of hard-constraint violations isolated to the Excluded audit log)
- **How we measured it:** Evaluated deterministically inside `runMatchingEngine` across the full **100-company dataset** (8 starter profiles + 92 synthetic Indian B2B profiles across 12 capability categories). Every qualified match is verified to have `failedHardConstraints.length === 0`, and the Sharma Foods benchmark confirms **Narmada Flexipack** ranks #1 (`99%`), **Malwa Crunch** matches spare capacity (`98%`), and **Coastal Pack Solutions** is excluded on all 3 failing hard constraints (FSSAI, Madhya Pradesh delivery, and MOQ `50,000 > 20,000`).

## What is real and what is mocked

| Part | Real / Mocked | Notes |
|------|---------------|-------|
| Plain-language structured intake | Real | Calls Gemini (`gemini-4-hydrogen`) via Express `POST /api/ai/extract` with strict JSON schema validation. |
| Two-sided matching & hard-constraint engine | Real | Deterministic rule-based engine (`src/engine/matcher.ts`) with unit/region normalization, semantic synonym matching, and 100-pt inspectable rubric. |
| AI-drafted editable introductions | Real | Calls Gemini via Express `POST /api/ai/intro` grounded in the exact match breakdown; users can edit or regenerate before sending. |
| Authentication & cloud persistence | Real (with optional local Demo mode) | Real Firebase Google Sign-In + Firestore with deployed owner-scoped security rules (`firestore.rules`). Includes a `localStorage`-backed Demo User mode for instant no-login testing. |
| Company catalog & contact details | Mocked (Synthetic) | 100 fictional Indian SME profiles (8 starter companies from `companies.json` + 92 synthetic profiles). Contains zero real personal data. |
| Sidebar persona switcher | Mocked (Demo helper) | Allows switching between demo company perspectives in one browser to test both sender and receiver sides of a connection request. |

## Data sources

| Source | Licence or terms | How we used it |
|--------|------------------|----------------|
| `sample-data/dealflow/companies.json` | Hackathon starter dataset (fictional data) | Seeded the 8 core starter companies (`Sharma Foods`, `Narmada Flexipack`, `Coastal Pack Solutions`, `Malwa Crunch`, etc.) with normalized structured numeric fields in `src/data/seedCompanies.ts`. |
| Synthetic Indian SME catalog (92 companies) | Original fictional data created for this project | Added 92 realistic fictional B2B companies across 12 industrial/FMCG categories (packaging, contract manufacturing, BOPP/PET films, freight logistics, fleet SaaS, FMCG distribution, rooftop solar, corrugated cartons, cold chain, spices/ingredients, resellers, D2C co-branding) to make matching and filtering realistic at 100 profiles. |

## Business model

- **Customer & who pays:** Indian manufacturing SMEs, packaging/raw-material suppliers, logistics operators, and D2C brands. **Buyers join and post requirements for free** to maximize demand liquidity; **sellers and service providers pay** for qualified inbound demand, verified trust placement, and higher monthly outreach volume.
- **Free vs. Paid tiers:**
  - **Free Tier:** Company profile, plain-language AI intake, unlimited browsing of ranked & explained matches, and up to 5 connection requests per month.
  - **Growth Tier (₹2,999/month):** Unlimited connection requests, instant opportunity alerts when matching buyers post RFQs, verified GST/FSSAI trust badge, and priority ranking tie-breakers.
  - **Pro / Enterprise Tier (₹7,999/month):** Multi-user procurement & sales seats, deal pipeline tracking, bulk catalog upload, and dedicated regional category insights.
- **Solving the cold start (First 100–500 users):** Avoid launching horizontally across all of India at once. Seed **one dense industrial corridor first** (e.g., the Indore–Pithampur–Bhopal food processing & packaging cluster in Madhya Pradesh) through local MSME associations, industrial estate committees, and trade bodies. Onboard 50 anchor buyers with active monthly procurement needs first so every packaging, ingredient, and logistics supplier who joins sees immediate, qualified buyer matches on Day 1.
- **Keeping companies on the platform after the first intro:** Prevent disintermediation by making DealFlow the lightweight commercial workspace for repeat B2B orders—storing verified compliance documents (FSSAI, ISO, GST certificates), side-by-side quote comparisons, repeat purchase re-order triggers, and a cumulative **Trust Score** built from completed deals and on-time response rates that helps reliable suppliers win their next 10 buyers.

## Next steps

With one more month, we would build:

1. **Verifiable Trust Score:** Combine GSTIN/FSSAI document checks, years active, profile completeness, median response time, and post-deal ratings into an inspectable trust indicator alongside match fit.
2. **Guided First-Time Onboarding Wizard:** Automatically walk newly signed-in businesses through registering their company profile and publishing their first plain-language need or offer in under 60 seconds.
3. **Deal Pipeline Tracking:** Extend Connection Requests into a structured commercial pipeline (`Requested → In Discussion → Sample / Quote Shared → Closed Won`) with shared spec notes.
4. **Proactive Opportunity Feed & Alerts:** Trigger real-time in-app, email, or WhatsApp notifications whenever a newly joined company or updated listing creates a high-score match.
5. **Multi-Party Deal Assembly:** Automatically bundle complementary partners for complex deals (e.g., pairing a D2C snack brand with a contract manufacturer, an FSSAI pouch supplier, and a regional PTL logistics carrier).
