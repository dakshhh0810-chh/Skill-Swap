# SkillSwap — Peer Skill Exchange & Time-Credit Platform

SkillSwap is a responsive, client-side peer-to-peer skill exchange and time-credit web application built with React, TypeScript, and Vite. Students browse skill offers, book 30- or 60-minute peer sessions using time-credits, cancel with time-aware refund rules, rate completed sessions, and manage their own mentoring offers and bookings—with **zero login required** and all state persisted in browser `localStorage`.

- **Roll Number:** `2601010043` (configured in `src/config/constants.ts`)

---

## Technologies Used

- **Frontend Framework:** React 19 (`react`, `react-dom`)
- **Language:** TypeScript (`~5.7.2`, strict mode enabled via `tsconfig.app.json`)
- **Build Tool:** Vite 6 (`vite`, `@vitejs/plugin-react`)
- **Icons:** Lucide React (`lucide-react`)
- **Testing:** Vitest 3 (`vitest`)
- **Styling:** Custom modular CSS (`src/index.css`) with CSS variables (white, off-white, brown, and bright pastel palette), responsive CSS Grid/Flexbox, opening splash animation, and `prefers-reduced-motion` support
- **Persistence:** Browser `localStorage` (`skillswap_platform_state_v1`)

---

## Implemented Features

### 1. Landing Experience, Member Switcher & Opening Animation
- **Opening Splash & Reveal Choreography (`src/components/OpeningSplash.tsx`, `src/index.css`):** Animated intro curtain displaying the SkillSwap emblem and roll number (`2601010043`), dismissible on click/keyboard or automatically after ~1.15s, followed by staggered entrance animations across the header, hero, and offer cards.
- **Demo Member Switcher (`src/components/HeaderBar.tsx`, `src/components/LandingHero.tsx`):** Dropdown and quick-switch pills for 5 student members (**Aarav Sharma**, **Priya Nair**, **Rohan Verma**, **Meera Iyer**, **Kabir Mehta**). Switching members updates **Skill Marketplace**, **Credit Wallet**, **My Sessions**, and **Mentor Desk** immediately.
- **Reset Demo Data:** Confirmation dialog that restores all initial members, 14 offers, slots, sessions, and reconciled ledgers in `localStorage`.
- **Live Real-Time Clock:** Updates every second (`Date.now()`) to evaluate past slots, session start eligibility, and the 2-hour cancellation window transparently.

### 2. Centralized State & Single Source of Truth (`src/services/skillSwapService.ts`)
- All mutations (`bookSession`, `cancelSession`, `completeSession`, `rateSession`, `createOffer`, `addSlotToOffer`, `setActiveMember`, `resetDemoData`) live in one pure domain service.
- **Credit Invariant:** Every member starts with **10 credits**. A member's balance always equals `10 + sum(ledger entries for that member)`. Credits are deducted from the learner upon booking and credited to the mentor **only** when a session is marked **Completed**.

### 3. Skill Marketplace & Session Booking (`src/components/MarketplaceView.tsx`)
- **14 Seeded Student Skill Offers (`src/data/seedData.ts`):** Covers `Programming`, `Design`, `Music`, `Languages`, `Academics`, and `Data & AI` across `Beginner`, `Intermediate`, and `Advanced` levels, `30` or `60` minute durations, and `1–5` credit costs, with slots across the next 7 days (including `<2h`, `>=2h`, past slots, and a **Fully Booked** offer).
- **Combined Search, Filter & Sort:** Search by offer title or mentor name, filter by Category and Level, and sort by Average Rating (high to low) or Credit Cost (low to high / high to low).
- **5 Ordered Booking Validation Checks:**
  1. Blocks booking your own skill offer.
  2. Blocks already-taken or past time slots.
  3. Enforces a maximum of **3 active `Booked` sessions** per learner.
  4. Blocks overlapping `[slotStart, slotEnd)` time windows with existing `Booked` sessions.
  5. Blocks booking when credit balance is less than the offer's credit cost.
- Displays a booking confirmation modal with the generated `BK-...` booking ID upon success.

### 4. Credit Wallet (`src/components/WalletView.tsx`)
- Displays current balance, total earned, total spent, total refunded, and an explicit **Ledger Reconciliation** banner verifying `10 (start) + net ledger = current balance`.
- Displays a transaction ledger of every `booking`, `refund`, and `earning` entry with timestamps, booking IDs, skill titles, signed credit amounts, and running balances (toggleable between chronological and newest-first).

### 5. My Sessions (`src/components/MySessionsView.tsx`)
- Lists all sessions where the active member is the learner with status filters (`All`, `Booked`, `Completed`, `Cancelled`).
- **2-Hour Cancellation Window:** Cancelling `>= 2 hours` (`7,200,000 ms`) before start refunds **100%** of credits; cancelling `< 2 hours` before start refunds **`Math.floor(cost * 0.5)`** (logging a `refund` ledger entry even for `0`-credit 1-credit late cancellations) and reopens the slot.
- **One-Time Rating:** Learners can submit a 1–5 star rating and optional note once per `Completed` session, updating the offer's average rating and review count across the Marketplace.

### 6. Mentor Desk (`src/components/MentorDeskView.tsx`)
- **Create Skill Offer:** Validates non-empty title/category, level, duration (`30`/`60`), credit cost (`1–5`), and at least one non-overlapping future time slot.
- **Add Future Slots:** Mentors can append additional future slots to any of their existing offers.
- **Mentor Bookings & Completion:** Lists bookings on the active mentor's offers sorted by start time, allowing **Mark Completed** only when `Date.now() >= session.startTime`, at which point credits are added to the mentor's wallet via an `earning` ledger entry.

---

## Installation & Run Instructions

### Prerequisites
- Node.js (verified on `v24.21.0`) and npm (verified on `11.19.0`)

### Steps
```bash
# 1. Install dependencies
npm install

# 2. Start the local development server
npm run dev

# 3. Run unit tests
npm test
```

---

## Production Build Instructions

```bash
# Type-check with TypeScript and build optimized assets into dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## GitHub and Vercel Deployment Instructions

### Push to GitHub
```bash
git init
git add .
git commit -m "Initial SkillSwap application"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### Deploy to Vercel
**Option A — Vercel Dashboard (Recommended):**
1. Import your GitHub repository in [Vercel](https://vercel.com/).
2. Keep the auto-detected **Vite** framework preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Click **Deploy**.

**Option B — Vercel CLI:**
```bash
npm install -g vercel
vercel
vercel --prod
```
*(Note: `vite.config.ts` uses `base: './'`, which also works cleanly on static hosts such as GitHub Pages and Netlify.)*

---

## AI Tools Used

- **Antigravity (Gemini 4 Hydrogen):** Used for scaffolding the Vite + React + TypeScript project structure, implementing the centralized domain state service and seed data, designing the responsive UI and animations, authoring the Vitest test suite, and generating this documentation.

---

## Actual Test Results and Known Issues

### Observed Test & Build Results
- **Unit Tests (`npm test` / `vitest run`):** **6 / 6 tests passed** in `src/services/skillSwapService.test.ts`:
  - Seeds at least 12 offers (14 seeded) and reconciles all 5 member wallets.
  - Enforces all 5 booking checks in exact order.
  - Deducts learner credits at booking and credits mentor only upon completion.
  - Handles the 2-hour cancellation refund boundary (`>= 2h` 100%, `< 2h` 50% floored, and 1-credit `0`-refund ledger entry).
  - Allows rating a `Completed` session once and updates offer average rating.
  - Validates offer creation and adding future slots strictly.
- **Typecheck & Production Build (`npm run build` / `tsc -b && vite build`):** Completed with exit code `0`, generating `dist/index.html` and bundled CSS/JS assets.

### Known Issues & Limitations
- **No Automated Browser/UI Tests:** Automated coverage via Vitest covers the centralized domain service (`skillSwapService.ts`) and seed data; React component interactions and visual layout were not executed under a headless browser test runner such as Playwright or Testing Library.
- **Browser-Local Persistence Only:** All data is stored in `localStorage` (`skillswap_platform_state_v1`), so bookings, offers, and balances are local to a single browser profile and do not sync across devices or users.
- **Time-Relative Seed Slots:** Initial demo slots are generated relative to `Date.now()` when seed data is first created or reset. If the app sits unused for several days without resetting, seeded future slots will age into the past (use **Reset Demo Data** or **Mentor Desk** to refresh/add future slots).
- **`localStorage` Requirement:** In browser environments where `localStorage` is disabled or restricted, state persists only in memory for the current tab session.
