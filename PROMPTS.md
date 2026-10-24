# Prompt Traceability Log (PROMPTS.md)

## Project Overview
- **Project**: Digital End-to-End Frequent Flyer Portal for Airline Floor Staff & Operations
- **Tech Stack**: React 19, TypeScript 5, Vite 8, Vitest, DOMPurify, Lucide-React
- **Architecture**: Test-Driven Development (TDD) via AI, Monochromatic Corporate Design System, Strict A11y & XSS Protections
- **Author/Lead**: Product Manager & Antigravity AI Engineering Team

---

## Prompt Sequence & Engineering Strategy

### Phase 1: Context Ingestion and Requirements Decomposition
- **Prompt Objective**: Analyze ticket requirements, TRD happy/unhappy paths, and enterprise NFR constraints.
- **Engineered Prompt**:
  ```markdown
  Analyze the client Slack ticket and Technical Requirements Document (TRD) for the End-to-End Frequent Flyer Portal:
  1. Agile User Stories: Staff access, immediate query responses, consistent structured data.
  2. Unhappy Paths: Empty states ("No data found"), Bad Connectivity (Slow 3G / offline simulation with loading indicator), Invalid inputs (XSS sanitization, validation, highlighting offending fields in red).
  3. Non-Functional Requirements: 100% accessible ARIA labels/keyboard nav, simulated telemetry ping '[Analytics] User interacted with End-to-End Frequent Flyer Portal', strict input sanitization.
  4. Brand & Corporate Standards: Strict monochromatic corporate design (no purple gradients, no pill-shaped buttons, no emojis, no em dashes, no fake reviews/metrics, no vague hero text), custom domain configuration, custom favicon, privacy policy page, and terms and conditions page.
  ```
- **Rationale**: Establishes boundaries upfront to eliminate AI hallucinations and aesthetic drift.

---

### Phase 2: Test-Driven Development (TDD Red Phase)
- **Prompt Objective**: Write the end-to-end unit test suite in Vitest before implementing production code to verify all Happy Path, Unhappy Path, and NFR criteria.
- **Engineered Prompt**:
  ```markdown
  Create the test suite in `src/test/portal.test.tsx` using Vitest and React Testing Library before writing final implementation.
  Cover:
  - Happy Path: Member search, profile inspection, miles balance, tier progression, member enrollment, missing flight mileage credits, and upgrade redemptions.
  - Unhappy Path: Empty states ("No data found" for zero search matches), network latency simulation with visible loading indicator, and form validation blocking submission with red highlighting.
  - NFRs: ARIA accessibility labels, simulated analytics logging, and input sanitization against XSS attacks.
  - Policy & Domain: Privacy Policy, Terms & Conditions, and Custom Domain configuration tabs.
  Execute `npm run test` to verify the tests fail initially as expected under TDD.
  ```
- **Outcome**: 14 tests written, failing with 14 failures against blank template.

---

### Phase 3: Core Logic, Domain Modeling & Store Implementation
- **Prompt Objective**: Implement domain types, XSS sanitizer, simulated telemetry, mock airline data, and state management hook.
- **Engineered Prompt**:
  ```markdown
  Implement the core architectural modules:
  1. `src/types/index.ts`: FrequentFlyerMember, FlightRecord, RedemptionRecord, TierLevel, NetworkMode.
  2. `src/utils/sanitize.ts`: DOMPurify-based XSS sanitizer stripping script tags and malicious payloads.
  3. `src/utils/telemetry.ts`: Console analytics logger emitting '[Analytics] User interacted with End-to-End Frequent Flyer Portal'.
  4. `src/data/mockMembers.ts`: Pre-seeded realistic airline frequent flyer profiles (Eleanor Vance, Marcus Sterling, Samantha Reed, David Chen).
  5. `src/hooks/useFrequentFlyerStore.ts`: Local storage persistence, search filtering, Slow 3G latency simulation, member enrollment, mileage crediting, and upgrade redemption.
  ```

---

### Phase 4: Accessible Component Engineering (TDD Green Phase)
- **Prompt Objective**: Build accessible corporate components and wire them into the main application.
- **Engineered Prompt**:
  ```markdown
  Construct the component architecture:
  - `Header.tsx`: Monochromatic corporate navigation, aviation brand mark, network status switcher (Online, Slow 3G, Offline), and enrollment action.
  - `NetworkStatusBanner.tsx`: Visual alert for Slow 3G simulation and offline cache fallback.
  - `MemberSearch.tsx`: Accessible search bar with dynamic loading spinner for Slow 3G queries.
  - `MemberList.tsx`: Member roster with tier badges and user-friendly "No data found" empty state.
  - `MemberDetail.tsx`: Profile summary, tier progress bar, flight history table, and miles ledger.
  - `EnrollMemberModal.tsx`: Accessible dialog with red validation highlighting (.field-error, aria-invalid) and XSS sanitization.
  - `ClaimMilesModal.tsx`: Retroactive flight mileage claim form.
  - `RedeemUpgradeModal.tsx`: Cabin upgrade and lounge pass redemption modal.
  - `DomainSettings.tsx`: Custom domain setup, DNS records table, and SSL status.
  - `PrivacyPolicy.tsx` & `TermsConditions.tsx`: Comprehensive regulatory policy pages.
  - `App.tsx`: Main coordinating view with accessibility skip links and telemetry triggers.
  ```
- **Outcome**: Tests progressed from 14 failing to 14 passing.

---

### Phase 5: Monochromatic Design System & Anti-Slop Enforcement
- **Prompt Objective**: Replace default styles with a corporate monochromatic design system and eliminate all non-compliant patterns.
- **Engineered Prompt**:
  ```markdown
  Update `src/index.css`:
  - Strict monochromatic palette: Slate-950, Slate-900, Slate-800, Slate-200, Slate-50, and clean white.
  - High-contrast alert tokens: Red (#dc2626) for validation errors, Emerald (#047857) for confirmed transactions.
  - Form validation: .field-error class with high-contrast red border and background for offending inputs.
  - No purple gradients, no pill-shaped buttons (crisp 4px border radius), no emojis, no em dashes, no vague copy.
  - Add custom SVG aviation favicon in `public/favicon.svg`.
  - Add SEO meta description and descriptive page title in `index.html`.
  ```

---

### Phase 6: Quality Assurance, Linting & Production Build
- **Prompt Objective**: Ensure zero ESLint warnings, type correctness, and successful production bundle compilation.
- **Engineered Prompt**:
  ```markdown
  Execute quality audit:
  1. Run `npm run lint` with oxlint; remove any unused imports or impure render expressions to guarantee zero warnings.
  2. Configure `verbatimModuleSyntax` compatibility with `import type` across all files.
  3. Execute `npm run test` to confirm all 14 tests pass.
  4. Run `npm run build` to compile the production bundle in `dist/`.
  ```
- **Outcome**: Zero lint warnings, 14 passing unit tests, and production build bundled in 177ms.

---

## Definition of Done (DoD) Verification
- [x] Code compiles and runs successfully without fatal errors (`npm run build`).
- [x] Passes Linting with zero ESLint warnings and zero unused imports (`npm run lint`).
- [x] Matches all Happy and Unhappy Path Acceptance Criteria (`14/14 tests passing`).
- [x] PROMPTS.md included in root directory documenting prompt engineering lifecycle.
- [x] No real API keys or sensitive PII hardcoded in source.
- [x] Custom domain management view and DNS configuration included.
- [x] Monochromatic corporate aesthetic with 100% accessible ARIA labels and keyboard navigation.
