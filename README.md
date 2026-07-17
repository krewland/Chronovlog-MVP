# Chronovlog — MVP

A small-circle "log your day in short clips" app. Core loop: record a 2–4s **Log**,
see your circle's grid for today, comment on each other's Logs. **Zip** (quick photo)
included as a lighter secondary post type.

This is a deliberately cut-down MVP — enough to test on a real phone today and to be
the seed of a store submission. Not included yet: split-screen stitching/sync, push
notifications, streaks, discovery. Add those after the core loop is proven.

---

## 1. Get it running (≈20–30 min)

### A. Supabase (backend — free tier is enough for a test build)
1. Go to https://supabase.com → New project.
2. Once created, open **SQL Editor** → paste the contents of `supabase/schema.sql` → Run.
   This creates all tables, row-level security policies, and two storage buckets (`logs`, `zips`).
3. Go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon public` key
4. Go to **Authentication → Providers → Email** and make sure Email OTP is enabled
   (it is by default). For a same-day test you can leave "Confirm email" as-is — Supabase
   sends a 6-digit code, which is what `app/(auth)/verify.tsx` expects.

### B. Project setup (in Replit or locally)
1. Import this folder into Replit as a new Node.js/Expo project (or unzip locally).
2. Copy `.env.example` to `.env` and fill in your Supabase URL + anon key from step A.3.
3. Install dependencies:
   ```
   npm install
   ```
4. Start it:
   ```
   npx expo start
   ```
5. Scan the QR code with **Expo Go** (App Store / Play Store) on your phone to test
   immediately — no build needed for this step.

At this point you have a working app on your own phone: sign up, create a circle,
share the join code with a friend, record Logs, see the grid, comment.

---

## 2. From Expo Go to an installable app

Expo Go is great for testing but isn't what you submit to stores. Next step is an
**EAS Build** (Expo's build service — free tier available):

```
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview   # installable APK
eas build --platform ios --profile preview        # needs Apple Developer account, see below
```

The Android preview build gives you an APK/AAB you can install directly on a device
right away — useful for demoing before the store listing is ready.

---

## 3. Store submission checklist (the part that takes days, not hours)

Start both of these **immediately**, in parallel with development — they're the
actual bottleneck:

### Google Play
- [ ] Create a Google Play Console account — **$25 one-time** — play.google.com/console
- [ ] New personal developer accounts require identity verification (can take up to
      ~2 days as of 2026 policy)
- [ ] Once verified: create app listing → fill in Store Listing (name, description,
      screenshots, icon) → Content rating questionnaire → Data safety form (be accurate:
      you collect email, camera/mic media, and it's shared within private circles only)
- [ ] Upload the AAB from `eas build --platform android`
- [ ] Start with an **Internal Testing** track — this goes live in ~minutes to testers
      you add by email, before you ever submit to full review. Good for showing people
      the app fast while production review is pending.

### Apple App Store
- [ ] Enroll in Apple Developer Program — **$99/year** — developer.apple.com
- [ ] Individual accounts: usually same-day to ~48hrs. Organization accounts need
      D-U-N-S verification (can take longer) — enroll as an individual if you want speed.
- [ ] Create the app in App Store Connect, matching bundle ID `com.chronovlog.app`
- [ ] Upload build via `eas submit --platform ios` (after `eas build`)
- [ ] Fill in App Privacy details, screenshots, description
- [ ] Submit for review — typically 24–48 hours, can be longer for new social/camera apps

### Both stores will ask about:
- **Privacy Policy URL** — you need a real one, hosted anywhere (a simple static page
  is fine). It must accurately describe: email collection, camera/mic access, and that
  photos/videos are shared only within a user's private circle.
- **Content rating** — this app allows user-generated photo/video content shared with
  other users, so expect a Teen-equivalent rating, same as the original app.
- **Age gate** — consider requiring users to confirm they're 13+ (or your target
  market's minimum) at signup; add this to the signup flow before submitting.

---

## 4. What's deliberately NOT built yet (roadmap after the MVP proves out)

- Split-screen sync of multiple circle members' Logs into one composed view
- Push notifications ("your circle is waiting on you")
- Streaks / daily reminder mechanics
- Public/discoverable circles
- Video compression before upload (right now it uploads raw camera output — fine for
  testing, but you'll want to compress client-side before a real launch to save
  storage costs and load time)

---

## 5. Files at a glance

```
app/
  _layout.tsx           # session handling, auth redirect
  index.tsx              # brief loading screen
  (auth)/login.tsx        # email entry
  (auth)/verify.tsx       # OTP code entry
  (tabs)/circles.tsx      # create/join/list circles
  (tabs)/feed.tsx         # today's grid for active circle
  (tabs)/camera.tsx       # record Log / capture Zip
  (tabs)/profile.tsx      # username + sign out
  log/[id].tsx            # video playback + comments
lib/
  supabase.ts             # client setup
  activeCircle.tsx         # shared "which circle am I viewing" state
  types.ts                 # shared TS types
supabase/
  schema.sql                # run this once in Supabase SQL editor
```
