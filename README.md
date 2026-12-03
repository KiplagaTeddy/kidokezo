# Kidokezo

Kidokezo is an accessible learning-app prototype with learner profiles, short lessons, lesson-specific practice quizzes, progress views, reading preferences, and a personal teacher lesson planner.

## Run locally

```bash
npm install
npm run dev:vercel
npm run build
npm run typecheck
npm test
npm run lint
```

Run `npm run dev:vercel` for the local UI and `/api/*` handlers on port 3000, then
run `npm run dev` in a second terminal for the Vite frontend on port 5173. Vite
proxies `/api/*` requests to port 3000. Configure the Redis variables in `.env.local`
to use account sign-in.

## Current data and privacy limits

- Learners must sign in or create an account before accessing lessons, practice, progress, or settings. Each learner account stores one profile, including progress, quiz results, weekly estimates, and preferences, on the server.
- Registration emails are stored with the account on the server and are not used to sign in. Use synthetic email addresses during testing.
- Learner profile data is not persisted in browser storage. At startup, legacy learner profile and sync-cache keys are removed before the account session is checked. If removal fails, learning stays locked.
- Learner changes are sent to the server. Offline or failed writes remain only in the open session's memory and are lost if the page closes before saving; the app does not cache them locally.
- Teacher plans are still stored in browser local storage under the signed-in teacher account's key on each device. They do not sync between devices.
- There is not yet an in-app control to delete a learner's server profile; learner account data has no central backup.
- Quiz latest/best first-try scores and attempt counts are stored with the learner profile and are visible in that learner's progress view.
- Weekly learning minutes are estimates based on authored lesson/question durations, not measured time.
- Use nicknames or test identities. Do not enter real student names, contact details, health information, or other sensitive information during prototype testing.
- Lesson content is bundled with the web app. The sign-in gate controls normal app navigation but does not keep bundled content secret from someone inspecting downloaded client files.

This prototype is suitable only for supervised formative usability testing with synthetic data. It is not ready for deployment with student data or as a school record system.

Teacher registration is self-selected and is not verified. Classroom membership grants immediate access to the selected learner account's profile, progress, quiz results, and estimated weekly minutes; teachers can change only the learner nickname and grade. Use synthetic accounts only.

## Backend configuration

Account sign-in and learner content require the backend. Configure `KV_REST_API_URL`
and `KV_REST_API_TOKEN`, or the equivalent
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` variables shown in
`.env.example`.

- `GET /api/health` reports Redis availability without exposing credentials.
- `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, and `/api/auth/me`
  provide account and session operations.
- `GET` and `PUT /api/learner-data` sync one learner profile per learner account. Teacher accounts cannot access learner sync data.
- `/api/classrooms` and its classroom/member endpoints let teacher accounts manage multiple classrooms, add learner accounts by username, view selected learning data, and edit learner nicknames/grades.
- Passwords use salted scrypt hashing and sessions use HttpOnly cookies.
- Live Redis registration/login requires valid deployment credentials and manual
  smoke testing; automated Vitest coverage validates schema and password behavior
  and mocks classroom API behavior, but cannot supply a real Redis deployment.

For learner account testing, create or sign in to a learner account, create its profile when prompted, then sign in to that account in another browser and confirm its profile and progress/settings load. Edit data on one browser and verify it is saved to the server. Test offline behavior and confirm pending changes are not persisted when the page is closed.

## Suggested supervised test session

Use one school device and a facilitator. Ask participants to use a nickname.
Prepare synthetic learner and teacher accounts before the session. Learners must sign
in or create an account before content opens. Sign out after each session; learner
profiles and progress are stored on the server, while teacher plans remain on the device.

1. Sign in or create a learner account, then create a profile and confirm its name/grade are shown.
2. Open a lesson, move through its sections, leave it, and confirm progress resumes.
3. Finish the lesson and take its quiz; confirm the questions match that lesson.
4. Try an incorrect and then correct answer; confirm feedback is clear and understandable, and that retries do not raise the first-try score.
5. Change text size, reading settings, and contrast; confirm choices persist after reload.
6. Sign out, then sign in with a second learner account; check that its settings, progress, and quiz completion are separate.
7. Sign in with a synthetic teacher account. Confirm learner accounts and signed-out sessions cannot open Teacher Space.
8. Create two classrooms, add a synthetic learner account by username, and verify only that learner's nickname, grade, progress, quiz results, and weekly estimates appear. Edit the nickname/grade, remove the learner, and confirm their account data remains.
9. Open Teacher Space, make a plan, reload to confirm it persists on that device, then remove and export a plan as text. Also edit and duplicate a plan, then download the printable HTML/PDF version.
10. Use keyboard-only navigation and, where possible, a screen reader and a small-screen device.
11. Sign out and reload; confirm that no lesson or learner data is available until signing in again.
12. Record confusing labels, accessibility barriers, device/browser, and any unexpected behavior without recording identifying participant details.

Additional checks:

12. Test the app with blocked local storage. Confirm a cleanup error is shown and learning remains gated.
13. Open one of the eight built-in lessons and confirm it has at least one matching practice question.
14. Test at 360 px, tablet, and desktop widths, plus large text and high contrast.
15. Test read-aloud on the actual browser/device, including unavailable-voice fallback.
16. Treat Watch mode and Kenyan Sign Language as clearly labeled previews until real media is reviewed with KSL users.

Do not treat a successful build as evidence of classroom readiness. Confirm the experience manually on the actual devices and browsers intended for testing.

## Project structure

- `src/components/kidokezo/kidokezo-app.tsx` — learner onboarding, lesson reading, quizzes, progress, settings, and navigation.
- `src/components/kidokezo/kidokezo-content.ts` — built-in lessons and associated practice questions.
- `src/components/kidokezo/learner-progress.ts` — per-lesson quiz outcome tracking.
- `src/components/kidokezo/teacher-space.tsx` — teacher lesson planner and classroom dashboard.
- `src/components/kidokezo/classroom-manager.tsx` — teacher-owned classroom roster and learner progress views.
- `src/components/ui/` — reusable UI primitives.
- `routes/` — TanStack route definitions and error boundary.
- `src/test/` — Vitest coverage for learner setup, lesson/quiz content consistency, and quiz outcome tracking.

## Checks

`npm run build` creates the production client bundle. `npm test` runs Vitest. `npm run lint` uses Oxlint.
