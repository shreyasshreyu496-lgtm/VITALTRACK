# VitalTrack — Architecture and Design

## Architecture and platform
The initialized Webdev `web-db-user` project is React 19 + Vite + TypeScript on the client, Express 4 + tRPC on the server, Drizzle ORM, and managed MySQL. It runs on the project-managed server/hosting. Keep existing framework dependencies and use tRPC for app APIs; use Express only for Better Auth's `/api/auth/*` handler and platform health/config routes. TypeScript strict mode is required. Use the existing project scripts and add targeted tests as the feature surface grows.

### Authentication
The requested email/password, Google, and Apple methods cannot be supplied by the starter's default Manus OAuth (which offers no password provider and no Apple provider). Use Better Auth with its Drizzle MySQL adapter. Map Better Auth's user/session/account/verification models to separate `auth_*` tables; leave the starter's base `users` table and Manus OAuth helper code intact but unused unless a later approved cleanup is useful. Do not create a fake Preview user or bypass real authentication.

Better Auth is app-owned auth, not Manus auth; its own cookie and sessions replace the starter cookie flow. Configure explicit trusted hosts/origins, `BETTER_AUTH_SECRET`, and secure HTTPS cookie attributes (`SameSite=None; Secure` for the cross-site HTTPS Preview; local plain HTTP is a separate explicit local setting). Do not overwrite the platform-owned `webdev_app_session` cookie. The Preview origin at initialization is `https://8328-i10ri0xp16ikpj3i88r0k-487312ae.sg1.manus.computer`; production and any custom domain must be added through configuration before live auth. OAuth provider buttons require server-side client credentials: Google client ID/secret and Apple client ID/Team ID/Key ID/private key. Apple requires a valid HTTPS callback and cannot be tested against localhost. Email verification/password-reset require a configured mail sender; use SMTP-compatible environment names and a protected secret flow. Provider secrets and Better Auth signing material are not committed. Missing providers are shown as unavailable rather than faked.

Better Auth references (reviewed 2026-12-31):
- [Express integration](https://better-auth.com/docs/integrations/express)
- [Drizzle adapter](https://better-auth.com/docs/adapters/drizzle)
- [Email/password and verification](https://better-auth.com/docs/authentication/email-password)
- [Google](https://better-auth.com/docs/authentication/google)
- [Apple](https://better-auth.com/docs/authentication/apple)
- [Security](https://better-auth.com/docs/reference/security)

### Database and ownership
MySQL is project-scoped and shared between development and publication; migrations and writes must be tested in `manus-webdev-test` and then applied only when authorized in the current phase. Preserve the template's pooled MySQL connection behavior (240-second idle timeout, `maxIdle < connectionLimit`, retry reads only). Use deterministic additive Drizzle migrations; never reset the managed database for tests.

Primary entities:
- `auth_users`, `auth_sessions`, `auth_accounts`, `auth_verifications`: Better Auth identities/sessions/OAuth credentials.
- `profiles`: owner account ID, display name, age band, optional sex, optional height/weight, activity level, goal, preference/allergy data, unit/language settings, current-profile/access metadata.
- `profile_consents`: profile-scoped AI processing, member-summary sharing and guardian/owner consent; actor, purpose, status, version, timestamp, revoke timestamp.
- `target_settings`: profile-scoped calorie/macronutrient targets, source/formula version, user override and timestamps.
- Later phases add meal/food, water, activity, vitals, reminders/notification logs, coach conversations/messages, daily summaries, connected sources, and audit events. Every health record has a `profile_id`; every query checks the authenticated account's profile ownership and any consent rule at the server, not only in the UI.

Never merge external identities by email. Do not log health values, access tokens, password-reset links, or request bodies. Account deletion later must delete auth identities and all profile-owned data, using transactional/ordered deletion and an audited confirmation path.

## Product and route map
Keep stable routes; phase-gate their implementation. `client/src/App.tsx` is the route owner.

- Public: `/` (Phase 6 landing), `/privacy`, `/safety`, `/faq`, `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`.
- Onboarding: `/onboarding` (Phase 1; resume-safe, skippable optional fields, consent captured explicitly).
- Authenticated app: `/app/dashboard`, `/app/nutrition`, `/app/water`, `/app/activity`, `/app/vitals`, `/app/coach`, `/app/settings`, `/app/profiles`, `/app/reminder-explainer`.
- Notification route: `/app/nutrition#<meal>` for the chosen meal; validate and allowlist the meal identifier.
- Phone navigation: compact bottom navigation; desktop: side rail with current profile indicator. User-requested landing page CTA links to sign-up without altering auth behavior.

Phase 1 provides auth, profile/onboarding, target estimator, and a settings shell. Phase 2+ routes may exist as explicit, honest “not ready” views or be introduced with their phase; do not represent unimplemented health tracking as functional.

## Target calculation policy
Use the published Mifflin–St Jeor resting-energy equation as a documented estimate, not a clinical measurement. Original adult sample was healthy participants aged 19–78: [Mifflin et al., 1990, PubMed](https://pubmed.ncbi.nlm.nih.gov/2305711/). Adult equations: male coefficient +5; female coefficient −161, with weight in kg, height in cm, age in years. For age-range input, show the assumption and use the selected band midpoint; if optional sex is skipped, display the two-equation range rather than silently selecting one. For profiles younger than 19 or outside the studied age range, do not claim the adult equation is validated; use manual targets until a separately reviewed pediatric/older-adult method is selected. Show formula and inputs and allow edit/override.

The Mifflin equation estimates resting energy, not total daily energy or a weight-loss prescription. Any activity conversion and goal adjustment must be separately disclosed and configurable. Initial Phase 1 does not silently subtract calories for “lose” or add calories for “gain”; present the estimate as a reference and require an explicit user override for a different target. A starter macro split may be editable and clearly labeled as a UI reference, never a personalized diet prescription. Adult AMDR ranges are carbohydrate 45–65%, fat 20–35%, and protein 10–35% of energy; these are ranges, not a single required split: [National Academies, 2024, Table 3-1](https://www.ncbi.nlm.nih.gov/books/NBK610333/table/pz25-3/). Child macro ranges differ, so Phase 1 does not apply adult macro defaults to child profiles.

## Mobile, activity, and reminders
Deliver web first; web entry allows manual activity. PWA browser push is a secondary path and requires install/push support, service worker, and a server push subscription/delivery flow. iPhone web push has installed-web-app/browser limitations. Phase 8 adds a Capacitor wrapper and uses native local notifications plus Apple Health/Health Connect integrations. Native health sources are requested only after explicit permission; sync incrementally with source IDs/idempotency keys, timestamps and retry/backoff, deduplicating records before aggregation. Manual entry remains available after denied/disconnected permissions.

Reminder choice is approved: both paths, native primary. Store per-profile enabled flags/times, quiet hours, timezone, permission state and profile device association. Show an explanation before the OS prompt; request only after an explicit button tap. The logged-in device/profile owns its reminders. Check quiet-hours and already-logged-meal rules before scheduling/delivery; use generic lock-screen-safe text. Explain delivery limits during setup.

## AI and scheduled work
Use the platform's server-side OpenAI-compatible service (`MANUS_API_URL`, `MANUS_API_KEY`) rather than a browser key or a hard-coded external key. Read the current model catalog before selecting a specific model; otherwise use the platform default as allowed. AI calls run only in authenticated, profile-authorized server procedures and only after per-profile AI consent. Use separate versioned prompts for coach and daily summary; treat user-provided and model output as untrusted. Allergy and medical guardrails run before and after the call. Fail closed on missing consent; AI outage never blocks non-AI features. Daily summary is opt-in and local-time scheduled; do not include medical values or unsupported inferences in notification previews.

## Privacy, security, and accessibility
- TLS at public endpoints; confirm managed MySQL at-rest encryption, backup retention, residency, and applicable contracts before public launch. No compliance certification is claimed.
- Server-side authentication and ownership checks on every profile-data query/mutation; strict profile isolation; explicit per-profile consent; least-privilege; password hashing and sessions handled by Better Auth; rate limiting; no open redirects.
- Separate secret configuration for Better Auth, mail, and OAuth credentials; `.env.example` contains placeholder names only.
- Minimal collection; no date of birth by default (age band only); scrub logs; no sensitive data in lock-screen strings or URLs.
- WCAG 2.2 AA: visible focus, keyboard operations, labels and screen-reader state, high contrast and large text. Use CSS/inline SVG animation only, reduced-motion still state and pause control (Phase 6).
- i18n structure from Phase 1; Spanish is the tentative second-language default, pending confirmation.

## Visual design
Three plausible styles and tail probabilities: quiet editorial wellness (0.06); warm kinetic studio (0.08); clinical data journal (0.04). Choose **warm kinetic studio**: welcoming motion and colorful detail around otherwise calm, trustworthy health data.

- **Movement:** contemporary wellness editorial with kinetic color accents, not a hospital dashboard or gamified weight-loss tracker.
- **Core principles:** calm trust; clear evidence; low-friction logging; inclusive, non-judgmental motivation.
- **Color philosophy:** deep evergreen and ink for high contrast and stability, warm ivory for breathing room, with coral, tangerine and mint accents for active state and celebration. Do not place essential text over an untested gradient.
- **Layout:** clear editorial hierarchy with a left-aligned content spine, a compact daily summary, and asymmetrical supporting cards rather than a dense uniform dashboard grid.
- **Signature elements:** an activity-ring/pulse motif; subtle rounded color tabs for meal/profile state; clear formula/“how this was calculated” disclosure.
- **Interaction/animation:** instant feedback, no surprise motion; motion is optional and pauseable, honors `prefers-reduced-motion`; transitions do not delay form or notification actions.
- **Typography:** a highly legible system sans stack for UI and data, with a restrained editorial serif for major headings only; numeric values use tabular figures.
- **Brand essence:** a practical daily companion that connects nutrition, movement, and vitals into understandable habits; personality: warm, precise, encouraging.
- **Voice:** encouraging and factual, never judgmental. Example: “A little context for today.” / “Your next step can be simple.”
- **Wordmark/mark:** a compact rounded track/ring with a small pulse notch, paired with a custom lowercase/Title Case wordmark; use a simple in-project vector mark, no stock medical imagery.
- **Signature color:** deep evergreen.

## Phase delivery and tests
1. Foundation — Better Auth, onboarding, profiles, targets, settings shell. Add unit tests for formula outputs/boundaries and macro conversion; integration tests for auth config and profile ownership; isolated migration validation.
2. Core tracking — nutrition, water, vitals, dashboard; test totals, conversions, CRUD, thresholds and disclaimer.
3. Activity and charts — manual logs, time series; test deduplication/retries and responsive charts.
4. Reminders — web push and permission sequence, per-profile schedules; unit/integration tests for permission order, decline, quiet hours, timezone, pre-logged skip and tap routing. Native device verification remains Phase 8.
5. AI Coach and summary — consent, guardrails, history, feedback, schedule; mocked tests for refusals, allergies, medical queries, timeouts and unavailable model.
6. Landing — hero, CTA, sections, lightweight motion; tests for render, CTA, reduced motion and pause/play; desktop and phone-size contrast check.
7. Offline, performance, accessibility and data export — queued writes/conflicts, WCAG audit, large text/high contrast, localization, CSV/JSON export, deletion; performance budgets.
8. Capacitor readiness and documentation — native local reminders, HealthKit/Health Connect, store readiness, privacy documentation; physical-device checks.

After each phase: tests, TypeScript, lint, production build, desktop/mobile checks, changes/open issues, what requires native validation, and a stop for user approval before the next phase. Database writes/migration/E2E tests run only in isolated test environments. No public publish unless requested.
