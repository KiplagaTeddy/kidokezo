# Kidokezo

Kidokezo is an accessible learning-app prototype with learner profiles, short lessons, lesson-specific practice quizzes, progress views, reading preferences, and a personal teacher lesson planner.

## Run locally

```bash
npm install
npm run dev
npm run build
npm run typecheck
npm test
npm run lint
```

## Current data and privacy limits

- Browser learner profiles, settings, progress, and teacher plans are stored in local storage.
- Local learner profiles and teacher plans are not protected by an account and do not sync to another browser or device.
- A learner account can hold one separate synced learner profile, including learning progress, quiz results, weekly estimates, and preferences. Local profiles are never uploaded automatically; the signed-in learner explicitly copies the active profile to the account.
- When a synced profile is available, changes save locally first and sync when connected. If another device has saved a newer version, the server copy wins; local profiles are not changed by sync.
- Clearing site data removes local profiles and the offline account copy; a synced learner profile remains on the server and can be loaded again by signing in. There is not yet an in-app control to delete that server copy.
- The app has no classroom roster, teacher view of learner results, or central data backup.
- Quiz latest/best first-try scores and attempt counts are stored with the learner profile and are visible in that learner's progress view.
- Weekly learning minutes are estimates based on authored lesson/question durations, not measured time.
- Use nicknames or test identities. Do not enter real student names, contact details, health information, or other sensitive information during prototype testing.
- The Settings page includes **Clear local test data** to remove local profiles, progress, preferences, and teacher plans from the current browser; it does not delete a synced server copy.

This prototype is suitable only for supervised formative usability testing with synthetic data. It is not ready for deployment with student data or as a school record system.

## Optional backend configuration

The presentation experience does not require the backend. To enable account storage,
configure `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or the equivalent
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` variables shown in
`.env.example`.

- `GET /api/health` reports Redis availability without exposing credentials.
- `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, and `/api/auth/me`
  provide account and session operations.
- `GET` and `PUT /api/learner-data` sync one learner profile per learner account. Teacher accounts cannot access learner sync data.
- Passwords use salted scrypt hashing and sessions use HttpOnly cookies.
- Live Redis registration/login requires valid deployment credentials and manual
  smoke testing; automated Vitest coverage validates schema and password behavior
  but cannot supply a real Redis deployment.

For learner sync smoke testing, create or sign in to a learner account, explicitly copy a nickname profile from Settings, then sign in to that account in another browser and confirm the synced profile and its progress/settings load. Edit data on one browser and verify it appears after sync in the other. To exercise conflict handling, make offline changes on one device, update the account from another, then reconnect the first device and confirm the newer server copy is used. Local profiles and teacher plans should remain unchanged.

## Suggested supervised test session

Use one school device and a facilitator. Ask participants to use a nickname.
Before the session, open Settings and use **Load presentation examples** for synthetic
profiles in new, progressing, completed, and high-contrast states. Use
**Clear local test data** after the session.

1. Create a learner profile and confirm the learner name/grade are shown.
2. Open a lesson, move through its sections, leave it, and confirm progress resumes.
3. Finish the lesson and take its quiz; confirm the questions match that lesson.
4. Try an incorrect and then correct answer; confirm feedback is clear and understandable, and that retries do not raise the first-try score.
5. Change text size, reading settings, and contrast; confirm choices persist after reload.
6. Create a second learner; check that settings, lesson progress, and quiz completion are separate.
7. Open Teacher Space, make a plan, reload to confirm it persists, then remove and export a plan as text.
   Also edit and duplicate a plan, then download the printable HTML/PDF version.
8. Use keyboard-only navigation and, where possible, a screen reader and a small-screen device.
9. In Settings, use **Clear local test data** and verify that the next launch starts at learner setup.
10. Record confusing labels, accessibility barriers, device/browser, and any unexpected behavior without recording identifying participant details.

Additional checks:

11. Press Escape and Tab inside the learner-picker dialog; confirm keyboard focus stays understandable and the dialog closes with Escape.
12. Test the app with blocked or malformed local storage. Confirm unreadable data is not silently overwritten and that the reset control is visible.
13. Open one of the eight built-in lessons and confirm it has at least one matching practice question.
14. Test at 360 px, tablet, and desktop widths, plus large text and high contrast.
15. Test read-aloud on the actual browser/device, including unavailable-voice fallback.
16. Treat Watch mode and Kenyan Sign Language as clearly labeled previews until real media is reviewed with KSL users.

Do not treat a successful build as evidence of classroom readiness. Confirm the experience manually on the actual devices and browsers intended for testing.

## Project structure

- `src/components/kidokezo/kidokezo-app.tsx` — learner onboarding, lesson reading, quizzes, progress, settings, and navigation.
- `src/components/kidokezo/kidokezo-content.ts` — built-in lessons and associated practice questions.
- `src/components/kidokezo/learner-progress.ts` — per-lesson quiz outcome tracking.
- `src/components/kidokezo/teacher-space.tsx` — local-only teacher lesson planner and plan export.
- `src/components/ui/` — reusable UI primitives.
- `routes/` — TanStack route definitions and error boundary.
- `src/test/` — Vitest coverage for learner setup, lesson/quiz content consistency, and quiz outcome tracking.

## Checks

`npm run build` creates the production client bundle. `npm test` runs Vitest. `npm run lint` uses Oxlint.
