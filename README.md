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

Expo Go will not work: the app uses native modules, so it needs this dev build. `android/` is generated from `app.config.ts`. Do not edit or commit it.

### Point it at your own backend

By default the app uses the hosted API. To use a server on your computer from the emulator:

```bash
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api AMRUNI_DEV_CLEARTEXT=1 npx expo run:android
```

Please test with a local server and made-up data, not real people's details.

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

Some buttons lead to screens that do not exist yet: settings, health record, medicines, PCOS check, journal, community, camps, therapies, learn, insurance, care sharing and Samadhana. The store, plans, programs, extra screening tools, case-history forms, reminders and Kannada text are also still to come. A few features need server routes that are not deployed yet.

## Working together

1. Pick something nobody else is on, and make a branch: `git checkout -b feat/medicines`
2. Before you push: `npx tsc --noEmit`
3. Open a pull request into `main`.

Use the shared components and theme colours instead of one-off styles. Never commit keys, `.env` files or patient data.
