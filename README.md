# Amruni mobile

The Amruni wellness app for Android: React Native, Expo SDK 58, TypeScript, expo-router, Skia and Reanimated. It talks to the Amruni FastAPI backend.

This is work in progress. See "What is not built yet" before you start on something.

## Run it

You need Node 20 or newer, Android Studio (with an emulator or a phone with USB debugging), and JDK 17 or newer (the one inside Android Studio works).

```bash
npm install
npx expo run:android     # first run builds the native app; it takes a while
npx expo start           # after that, just start the dev server
```

The app also opens in Expo Go for SDK 58, which is handy for a quick look. There the Android dock is a plain surface, because the liquid glass is our own native module. Use the dev build for real work. `android/` is generated from `app.config.ts`. Do not edit or commit it.

### Point it at your own backend

By default the app uses the hosted API. To use a server on your computer from the emulator:

```bash
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api AMRUNI_DEV_CLEARTEXT=1 npx expo run:android
```

Please test with a local server and made-up data, not real people's details.

## Server and website

`backend/` holds the FastAPI server (`backend/server`) and the patient, doctor and admin websites (`backend/amruni-app`). It is a copy of the work in the Amruni-Internship repo, plus everything this app needs that is not in that repo's main yet. The two training datasets are left out: put them in `backend/server/datasets/` to have cycle prediction and PCOS screening trained on them. See `backend/server/README.md` to run it.

## Where things are

| Path | What is there |
| --- | --- |
| `app/` | Screens. Each file is a route (expo-router). |
| `src/ui/` | Shared components: `Screen`, `Sheet`, `Button`, `Card`, `Text`, `NavBar` |
| `src/theme/` | Colours, type, spacing, motion |
| `src/features/` | Feature code: mood, cycle, consult, SOS, consent |
| `src/services/` | API calls, offline queue and cache. `endpoints.ts` is the only place that knows the server's shapes. |
| `src/store/` | Signed-in state and the onboarding draft |
| `src/data/`, `src/lib/` | Questionnaires and content; date, cycle and life-stage logic |

## What is not built yet

- **Kannada:** every line on every screen is translated, in `src/data/kn.ts` and `src/data/knScreens.ts`, and `npm test` fails when one is missing. Articles, the daily program steps, the standard questionnaires, the health form questions and About are still English. A native speaker has not checked any of it.
- **Server routes that are not deployed:** plans, programs, camp sign-up, new articles, profile details, consents, data export and closing an account. Against the hosted API the app says these are not live yet.
- **Waiting on outside accounts:** real payments (Razorpay), SMS codes, WhatsApp Business.
- **Not tested:** iPhone flows, TalkBack and VoiceOver, app lock.
- **Later:** AI receptionist, wearables, camera-based mood.

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

## Working together

1. Pick something nobody else is on, and make a branch: `git checkout -b feat/medicines`
2. Before you push: `npx tsc --noEmit`
3. Open a pull request into `main`.

Use the shared components and theme colours instead of one-off styles. Never commit keys, `.env` files or patient data.
