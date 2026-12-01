# Kidokezo Handover

## Project summary

Kidokezo is an accessible, mobile-friendly React and TypeScript learning app for children. It includes built-in and custom lessons, a read-aloud reader, untimed practice quizzes, per-learner progress, reading preferences, local learner management, a protected teacher area, optional teacher accounts, and short-code lesson sharing.

The frontend is a Vite single-page application. Production API endpoints are implemented as Vercel Node functions and use Upstash Redis for accounts, sessions, rate limiting, and published lessons.

## Tech stack

- React 19
- TypeScript
- Vite 8
- Oxlint
- Browser localStorage
- Web Speech API
- Vercel serverless functions
- Upstash Redis REST
- PWA manifest and service worker
- Atkinson Hyperlegible font

## Run and build

```bash
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

The development API helper is exposed on `window.api` only in development. `npm run build` runs `tsc -b` before `vite build`.

## Required environment

The API requires one of these Redis variable pairs:

- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
- `KV_REST_API_URL` and `KV_REST_API_TOKEN`

Account and lesson-sharing API operations also require Redis to be available. The learning experience can continue without the network; accounts and fetching a shared lesson require connectivity.

## Repository structure

```text
.
├── api/
│   ├── auth/
│   │   ├── login.ts
│   │   ├── logout.ts
│   │   ├── me.ts
│   │   └── register.ts
│   ├── lessons/
│   │   ├── [code].ts
│   │   └── index.ts
│   ├── _lib/
│   │   ├── password.ts
│   │   ├── rateLimit.ts
│   │   ├── redis.ts
│   │   ├── session.ts
│   │   └── shareCode.ts
│   └── health.ts
├── public/
│   ├── manifest.webmanifest
│   ├── sw.js
│   └── icons and touch icons
├── shared/
│   ├── authSchema.ts
│   ├── lessonSchema.ts
│   └── shareCode.ts
├── src/
│   ├── App.tsx
│   ├── AppState.tsx
│   ├── AuthState.tsx
│   ├── api.ts
│   ├── components/
│   ├── screens/
│   ├── styles/
│   ├── assets/
│   ├── lesson.ts
│   ├── parseLesson.ts
│   ├── router.ts
│   ├── storage.ts
│   ├── speech.ts
│   ├── stars.ts
│   └── shareLessons.ts
├── index.html
├── package.json
├── vite.config.ts
└── handover.md
```

## Frontend architecture

### Application shell

- `src/main.tsx` registers global styles and, in production, the service worker.
- `src/App.tsx` combines the auth and app-state providers, gates access behind learner selection/setup, and defines routes.
- `src/AppState.tsx` owns learners, active learner, custom lessons, lesson data, progress, and the local teacher PIN.
- `src/AuthState.tsx` owns account sign-in state and network/offline status.
- `src/router.ts` implements hash-based navigation such as `#/lessons/photosynthesis`. Routes do not use React Router.
- `src/components/Shell.tsx` owns the page shell, page title, route focus changes, and top/bottom navigation.

### Routes

| Route | Screen | Navigation |
|---|---|---|
| `/lessons` | Lessons | Main tab |
| `/lessons/:id` | Reader | Focus mode |
| `/code` | Enter share code | Focus mode |
| `/practice` | Practice lesson list | Main tab |
| `/practice/:id` | Untimed quiz | Focus mode |
| `/progress` | Progress and stars | Main tab |
| `/settings` | Reading, learner, account, and teacher settings | Main tab |
| `/settings/account` | Sign in, registration, or sign out | Main tab |
| `/settings/teacher` | Teacher lesson and PIN management | Teacher gated |
| `/settings/teacher/new` | Plain-text lesson editor | Teacher gated |

The default hash route is `/lessons`.

## Existing features

### Learner setup

- First run requires learner setup.
- A learner can be added by name, with a two-step name/readability setup.
- Bulk learner entry accepts one name per line.
- Names are normalized for duplicate detection.
- Multiple learners use a Who is Learning picker.
- Switching learners preserves separate settings and scores.
- Profiles can be deleted and individual progress can be cleared.

### Reading settings

Each learner can independently configure:

- Word size: 5 levels
- Colour theme: light, dark, and high contrast
- Reading speed: very slow through very fast
- Read-aloud speech where the browser supports `speechSynthesis`

Settings are applied through `src/applySettings.ts`. The reader highlights the currently spoken sentence and stops read-aloud playback when leaving or moving away from a section.

### Lessons

Built-in lessons live in `src/lesson.ts`. Built-in and custom lessons are combined in `AppState.lessons`.

The lessons screen:

- Groups lessons by subject
- Shows untried/finished status
- Displays the learner's best score
- Links to reading and code-entry flows

The reader:

- Shows sections one at a time
- Tracks section position
- Supports previous/next navigation
- Links from the final section to practice
- Handles missing lesson IDs with `LessonMissing`

### Practice and progress

- Quizzes are untimed.
- Answers are selected, checked, and explained one question at a time.
- The best score is persisted immediately after the final answer is checked.
- Quiz results show stars and new-best feedback.
- Progress awards up to 3 stars per lesson; star calculation is in `src/stars.ts`.
- Progress shows total stars and suggests a new or weak lesson.
- Scores remain local to the active learner.

### Teacher tools

The teacher area is protected by a device-local 4-digit PIN. The PIN is a simple accidental-access lock rather than strong security.

The teacher can:

- Set, change, remove, or lock the PIN
- List custom lessons
- Preview custom lessons
- Delete custom lessons
- Write lessons in a plain-text format
- Keep an unsaved draft in localStorage
- Validate lesson structure and limits before saving

The text lesson format uses `Title:`, `Summary:`, `#` section headings, `?` questions, `-` options, `*` before the correct option, and optional `Explanation:` lines. Parsing is in `src/parseLesson.ts`; shared limits and validation are in `shared/lessonSchema.ts`.

### Accounts

The account system supports:

- Teacher account registration
- Sign-in and sign-out
- HttpOnly session cookies
- Current-user lookup
- Offline and account-checking states
- Field-level validation and error feedback

Usernames use 3-30 letters, numbers, dots, dashes, or underscores and must start with an allowed alphanumeric character. Passwords must be 8-128 characters.

Passwords are Argon2id-hashed on the API. Password implementation details are in `api/_lib/password.ts`.

### Lesson sharing

The API can publish a validated lesson and return a 6-character code valid for 90 days. Learners enter the code on `/code`, fetch the lesson, validate it again locally, and save it under a `custom-shared-*` ID.

Sharing:

- `POST /api/lessons`
- `GET /api/lessons/:code`
- Requires a signed-in teacher account for publishing
- Uses rate limits and Redis storage
- Uses 90-day Redis expiry

The code format and validation are shared between frontend and API in `shared/shareCode.ts`.

## Local storage

Main browser-storage keys:

- `kidokezo-profiles`
- `kidokezo-custom-lessons`
- `kidokezo-pin`
- `kidokezo-draft`

Older single-learner keys `kidokezo-settings` and `kidokezo-progress` are migrated into a default profile when present. Storage failures are handled as non-fatal; values simply remain unavailable in memory only.

Note that clearing browser/site data removes profiles, scores, settings, custom lessons, drafts, and the teacher PIN.

## PWA and offline behavior

The app is installable through `public/manifest.webmanifest`.

`public/sw.js`:

- Pre-caches the app shell and production assets
- Uses network-first behavior for navigations
- Uses cache-first behavior for other same-origin assets
- Removes old named caches on activation
- Is registered only in production builds

The app shell, built-in lessons, and local data work offline. Auth, lesson publishing, and fetching shared lessons require server connectivity.

## API structure

Vercel API handlers live in `api/`:

- `/api/auth/register`
- `/api/auth/login`
- `/api/auth/logout`
- `/api/auth/me`
- `/api/lessons`
- `/api/lessons/:code`
- `/api/health`

All API handlers perform method checks and relevant input/rate-limit validation. Session cookies are HttpOnly, `SameSite=Lax`, and `Secure` outside localhost. Redis key namespaces include:

- `user:*`
- `username:*`
- `session:*`
- `lesson:*`
- Rate-limit keys managed by `api/_lib/rateLimit.ts`

## Accessibility patterns

The app consistently uses:

- Semantic headings and field labels
- Visible focus and `tabIndex={-1}` page/section headings
- Route-change focus movement
- Live regions for asynchronous status and saved changes
- Inline field errors with `aria-describedby`
- Confirmation dialogs for destructive actions
- Keyboard-operable controls
- Respectable contrast themes and a hyperlegible font

## Known implementation notes and gaps

- `src/shareLessons.ts` contains JSON lesson file export/import helpers, but it currently has no use found in the routed screens. It should be considered existing utility code, not a wired-in user feature.
- `src/api.ts` exports `publishLesson`, but no current screen calls it. The `/api/lessons` endpoint exists, while the connected UI for publishing an existing custom lesson has not been found.
- The built-in lessons are deliberately immutable. The teacher editor creates custom lessons only.
- Shared lessons are stored locally after retrieval. A shared lesson ID uses the share code and replaces/upserts the same code locally.
- The README is still mostly the default Vite template and does not describe the application.
- `.env.local` exists locally and contains environment configuration. Do not copy secrets into source or commit it.
- The worktree has pre-existing modifications in `src/components/LessonCard.tsx`, `src/lesson.ts`, `src/screens/Lessons.tsx`, `src/screens/Welcome.tsx`, `src/screens/WhoIsLearning.tsx`, `src/styles/base.css`, and `src/styles/screens.css`. Preserve these changes when making further edits.

## Suggested next developer checks

Before major changes, run:

```bash
npm run lint
npm run build
npm run dev
```

For sharing/account work, also verify Redis environment variables and Vercel local/API behavior. Exercise at least:

1. First-run and bulk learner setup
2. Multiple learners with separate settings and progress
3. Lesson reading and speech fallback
4. Quiz scoring and reload persistence
5. Teacher PIN set/change/remove/lock
6. Custom lesson draft, validation, save, preview, and delete
7. Account register/sign-in/sign-out and offline behavior
8. Shared-code publish/fetch/expiry behavior
