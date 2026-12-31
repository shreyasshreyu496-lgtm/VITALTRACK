# VitalTrack — Product Requirements

## Product and safety
VitalTrack is a wellness tool for tracking food, water, activity, and vitals and presenting clear daily guidance. It is not a medical device. It must not diagnose, prescribe, replace a clinician, or shame users. Every health-related screen shows a concise wellness disclaimer. Health-related messaging is positive and factual; lock-screen notifications contain no food names, values, or medical information.

## Accounts, profiles, and consent
- Email/password registration and sign-in, email verification, password reset, Google sign-in, and Apple sign-in.
- Onboarding collects age range, optional sex, height, weight, activity level, goal, dietary preferences/restrictions, and allergies. Each item explains why it is requested and may be skipped when not essential.
- One account can own multiple independent profiles. Profile data, targets, reminders, vitals, and activity stay isolated by profile.
- Switching profiles on a shared device requires a profile PIN or account-password confirmation.
- An account owner may see a member's summary only when that profile has granted consent. Consent is per profile and can be revoked.
- No child profile's data or notifications are sent to another family member by default. Child, guardian-consent, and market-specific policy must be reviewed before launch.

## Targets and tracking
- Show how calorie and macro estimates are calculated; allow manual edits and skips.
- Nutrition entries are grouped by breakfast, lunch, dinner, and snacks; add/search/custom/barcode/photo/recent/favourite flows, editable amounts and units, macro/fibre totals, templates, copy-yesterday, edit and delete.
- Water goal is editable; quick-add and progress ring.
- Vitals: blood pressure, heart rate, blood glucose, weight, temperature, oxygen saturation, timestamp and optional note; trend charts for 7/30/90 days.
- Activity: manual entry on web; Apple Health on iOS and Health Connect on Android native builds. Sync retry, permission-denial handling, and deduplication are required.
- Dashboard shows calories, macros, water, steps, vitals, daily summary, and a suggested next action, with links to detail views.

## AI and notifications
- Profile-scoped AI Diet Coach uses only necessary profile context and only with explicit AI-processing consent. Label all AI output. Respect allergies; refuse diagnosis, medication directions, and extreme restriction; send medical questions to a clinician. Feedback and clear-history are available. Core app functions remain available if AI is down.
- Daily AI summary is opt-in, local-time scheduled, positive, factual, and editable/off by the user.
- Water, vitals, summary, and per-meal reminders. Meal defaults: breakfast 8:00 AM, lunch 1:00 PM, dinner 7:30 PM. Default quiet hours: 10:00 PM–6:30 AM. Skip a meal reminder already logged that day. Tap opens Nutrition with the meal selected.
- Permission explanation must appear before any system prompt; the prompt is triggered only by an explicit “Allow reminders” tap. Declines are not auto-reprompted. Show allowed/not allowed/not supported state and platform-specific Settings instructions.
- Chosen platform path: both web and native reminders, native Capacitor local notifications primary. Setup says notifications can be suppressed or blocked, and browser push has platform restrictions.

## Landing page and accessibility
- Public landing route `/` with energetic, welcoming multicolour/gradient hero, headline covering nutrition/activity/vitals/AI Coach, one primary CTA, lightweight fitness animation under ~50 KB, pause/play, reduced-motion still frame, and no sound.
- Below the hero: features, how it works, privacy/safety, FAQ, and sign-up.
- Animation never covers mobile text or CTA. WCAG 2.2 AA, keyboard navigation, large text, high contrast, and screen-reader labels. English plus one additional language, with an extensible localization structure.

## Settings and data rights
- Profile details, targets/manual override, units, language; water/vitals/daily-summary/per-meal settings and time pickers; quiet hours and notification state.
- Data export to CSV/JSON, account deletion, retention explanation, connected health source disconnect.
- Protect health data in transit and at rest; profile-scoped authorization; minimum collection; AI consent; audit access; deletion removes profile data.

## Engineering and validation
- TypeScript strict mode. Unit tests for targets, totals, and step deduplication; integration and E2E tests for onboarding, nutrition, reminders, and landing page; alert thresholds/disclaimer and Family Mode isolation.
- CI checks: tests, type checks, lint, production build. Secrets are environment-only; `.env.example` contains placeholders. README documents setup and deployment.
- Offline nutrition/water/vitals logging and sync with conflict handling; dashboard target under 2 seconds on a mid-range phone over 4G; lazy-load charts and AI Coach.
- Build phases are approval gates: 1 Foundation; 2 Core tracking; 3 Activity/charts; 4 Reminders; 5 AI Coach/summary; 6 Landing; 7 Offline/performance/accessibility/export; 8 Capacitor/native readiness/store/privacy docs.
- Do not change navigation, authentication, or database schema outside an approved phase. Do not publish without explicit user instruction.

## Decisions and assumptions
- Gate 0 plan approved; reminders choice is (c) both, native primary.
- Starter stack is React/TypeScript + Express/tRPC + Drizzle/MySQL. The starter's Manus OAuth schema and routes do not meet the requested account methods; Phase 1 will use Better Auth (email/password, Google, Apple) with separate auth tables and will not use Manus OAuth for app users.
- Email delivery and social-provider credentials are required to exercise live verification/reset and social sign-in. They will be configured as protected server secrets, never committed or pasted into source.
- Proposed second language: Spanish, subject to review.
- Target estimates are editable and transparent; the initial calculator is an estimate, not medical advice. Adult vs child target handling and goal adjustments will be explicitly surfaced for review at the Phase 1 gate.
- Before public launch, confirm launch markets, minor/guardian consent rules, health-data retention/encryption guarantees, and vital-alert reference sources.
