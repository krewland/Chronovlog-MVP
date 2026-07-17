# Chronovlog

A small-circle "log your day in short clips" React Native / Expo mobile app.

## Stack
- **Framework**: Expo (SDK 51) + Expo Router
- **Backend**: Supabase (auth, database, storage)
- **Language**: TypeScript / React Native 0.74

## Running the app

```
npx expo start --tunnel
```

The workflow is configured and starts automatically. Scan the QR code in the console with **Expo Go** (App Store / Play Store) on your phone to test the app.

## Environment variables (set as Replit Secrets / Env Vars)

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) API key |

## First-time Supabase setup

1. Go to your Supabase project → SQL Editor
2. Paste and run the contents of `supabase/schema.sql`
3. This creates all tables, RLS policies, and storage buckets (`logs`, `zips`)

## EAS / Store builds

EAS project ID: `9a232a9c-b908-429c-9120-f993292dc8a4`

```
npm install -g eas-cli
eas login
eas build --platform android --profile preview   # installable APK
eas build --platform ios --profile preview        # needs Apple Developer account
```

## Project structure

```
app/
  _layout.tsx           # session handling, auth redirect
  index.tsx             # brief loading screen
  (auth)/login.tsx      # email entry
  (auth)/verify.tsx     # OTP code entry
  (tabs)/circles.tsx    # create/join/list circles
  (tabs)/feed.tsx       # today's grid for active circle
  (tabs)/camera.tsx     # record Log / capture Zip
  (tabs)/profile.tsx    # username + sign out
  log/[id].tsx          # video playback + comments
lib/
  supabase.ts           # Supabase client setup
  activeCircle.tsx      # shared "which circle am I viewing" state
  types.ts              # shared TypeScript types
supabase/
  schema.sql            # run once in Supabase SQL editor
```

## User preferences
