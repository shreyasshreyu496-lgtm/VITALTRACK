# VitalTrack

VitalTrack is a profile-scoped wellness app. It is not a medical device and does not diagnose, prescribe, or replace care from a qualified clinician. The current implementation is the Phase 1 foundation; nutrition, water, vitals, activity sync, reminders, AI, offline logging, and the full landing experience remain gated for later approved phases.

## Stack and commands

- React 19, Vite, TypeScript, Wouter, and tRPC client
- Express, tRPC, Better Auth, Drizzle ORM, and managed MySQL
- `pnpm dev` starts the development server (default `PORT=3000`).
- `pnpm check` runs strict TypeScript diagnostics.
- `pnpm test` runs the Vitest suite.
- `pnpm build` builds the client and server bundle.
- `pnpm exec drizzle-kit generate` creates an additive migration from the schema.
- `pnpm db:migrate` applies checked-in migrations to the configured `DATABASE_URL`.

Do not use `pnpm db:push` against a shared or production database. Review each generated migration and replay it in the isolated Webdev test environment before applying it to the project database.

## Environment

Copy `.env.example` to `.env` for local development and fill secrets only in a protected local environment or Webdev secret input. Never commit `.env` or send credentials in chat/source. `DATABASE_URL` must point to a dedicated local/test database for local writes. `BETTER_AUTH_SECRET` must be a high-entropy secret in production; development has an ephemeral per-process fallback, which invalidates sessions when the process restarts.

Email registration, verification, and password recovery are unavailable until SMTP is configured. Google and Apple buttons remain disabled until their provider credentials and callbacks are configured. Provider availability is read from the server; no placeholder login is provided.

For plain-HTTP local auth only, set `VITALTRACK_AUTH_LOCAL_HTTP=true`. Do not use that mode in public HTTPS Preview or production. Configure `BETTER_AUTH_URL` and `BETTER_AUTH_ALLOWED_HOSTS` for each trusted deployment host. HTTPS Preview cookies are configured for cross-site iframe use; browser third-party-cookie policy may still limit embedded sessions.

## Database and tests

Migrations are additive and preserve the starter `users` table. Application accounts use separate Better Auth tables; profiles, targets, and consent records are profile-scoped. The managed MySQL instance is shared by development and publication. Run migration replay and profile-ownership write tests only through `manus-webdev-test` (or an explicitly isolated local DB), never against the shared instance.

Before public release, review data retention/deletion, market-specific privacy rules, guardian/child consent, encryption guarantees, email deliverability, OAuth callbacks, and native app permissions. No compliance certification is claimed.
