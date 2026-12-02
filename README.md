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

- Learner names, settings, progress, and teacher plans are stored in the browser's local storage.
- Data does not sync to another browser or device and is not protected by a user account or password.
- Clearing site data, using private browsing, or changing devices may remove or hide saved data.
- The app has no classroom roster, teacher view of learner results, or central data backup.
- Quiz latest/best first-try scores and attempt counts are saved locally with each learner and are visible only in that learner's progress view.
- Weekly learning minutes are estimates based on authored lesson/question durations, not measured time.
- Use nicknames or test identities. Do not enter real student names, contact details, health information, or other sensitive information during prototype testing.
- The Settings page includes **Clear local test data** to remove learner profiles, progress, preferences, and teacher plans from the current browser.

This prototype is suitable only for supervised formative usability testing with synthetic data. It is not ready for deployment with student data or as a school record system.

## Suggested supervised test session

Use one school device and a facilitator. Ask participants to use a nickname.

1. Create a learner profile and confirm the learner name/grade are shown.
2. Open a lesson, move through its sections, leave it, and confirm progress resumes.
3. Finish the lesson and take its quiz; confirm the questions match that lesson.
4. Try an incorrect and then correct answer; confirm feedback is clear and understandable, and that retries do not raise the first-try score.
5. Change text size, reading settings, and contrast; confirm choices persist after reload.
6. Create a second learner; check that settings, lesson progress, and quiz completion are separate.
7. Open Teacher Space, make a plan, reload to confirm it persists, then remove and export a plan as text.
8. Use keyboard-only navigation and, where possible, a screen reader and a small-screen device.
9. In Settings, use **Clear local test data** and verify that the next launch starts at learner setup.
10. Record confusing labels, accessibility barriers, device/browser, and any unexpected behavior without recording identifying participant details.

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
