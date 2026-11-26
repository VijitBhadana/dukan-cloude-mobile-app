# DukanCloude App (Android + iOS)

React Native + Expo (SDK 58) app for DukanCloude — buyer, seller and delivery partner.
It uses the **same backend and database as the website** (`../backend`), so anything
created on the website shows up in the app and the other way round.

Progress and roadmap: `../mobile.md`.

## Tech

Expo Router (screens in `src/app/`), NativeWind (Tailwind — same colours, fonts and
class names as the website), TanStack Query, Zustand, React Hook Form + Zod,
expo-secure-store (login token), expo-image / image-picker / location.

```
src/
  app/              screens (Expo Router)
    (auth)/         login, register
    (buyer)/        home, search, cart, orders, account   ← guests too
    (seller)/       dashboard, shop, orders, chat, account
    (delivery)/     requests, my deliveries, account
    admin-on-web    admins are sent to the web admin panel
  components/       shared UI (ui/ = Button, Input, Card, Text, Logo, Screen...)
  lib/
    api/            backend client + every endpoint the website uses
    auth/           login session (keychain)
    theme/          website palette (light / dark / admin brand colour)
    config.ts       backend URL resolution
```

## Setup (once)

```bash
cd mobile-app
npm install
cp .env.example .env     # optional — see below
```

## Test on your phone over Wi-Fi (every week)

No USB cable needed. The phone and the PC must be on the **same Wi-Fi**.

1. **On the phone:** install **Expo Go** from the Play Store / App Store (it supports SDK 58).
2. **Backend:** either
   - run the backend on this PC (`cd ../backend && npm run start:dev`, port 4000) — the app
     finds it automatically at `http://<pc-wifi-ip>:4000/api`; on first run, allow
     Node.js through the Windows firewall (Private network), **or**
   - put the live backend URL in `.env`: `EXPO_PUBLIC_API_URL=https://<backend-host>/api`.
3. **On the PC:** `npm run start:go`
4. Scan the QR code with the phone (Android: inside Expo Go; iPhone: Camera app).
5. Edit code → the app on the phone reloads by itself. Shake the phone for the dev menu.

The **Account** tab (and the top of each home screen) shows whether the phone can reach
the server, and which URL it is using.

- Phone on a different network (mobile data, office Wi-Fi blocking devices)? Use
  `npm run start:tunnel` instead of `start:go`.
- Stale styles / cache issues: `npm run start:clear`.

### Later: development build (from Phase 1, once Firebase / Google Sign-In are added)

Push notifications and Google Sign-In use native code that Expo Go doesn't include. Then
we install our own "development build" APK on the phone **once**:

```bash
npm run build:dev        # EAS cloud build → download link / QR for the APK
npm start                # then scan the QR as above — same wireless workflow
```

A new development build is only needed when a native library is added; normal code
changes still arrive over Wi-Fi.

### Test APK for others (end of every phase)

```bash
npm run build:preview    # standalone APK, no PC needed — share the download link
```

## Checks

```bash
npm run typecheck
npm run doctor
```

## Keys / files still needed

See "Keys & accounts needed" in `../mobile.md`. Firebase files go in `firebase/`.
