# Tests and results

Results of 23 December 2026, on GitHub Actions.

| Suite | Command | Result |
|---|---|---|
| App logic: sealed content, prayer times, daylight saving, Hijri, alerts, khatma, quiz, backup and merge, ad policy | `cd apps/mobile && npm test` | 35 of 35 |
| Expo project health | `npx expo-doctor` | 20 of 20 |
| API on real PostgreSQL 16: accounts, sync, roles, rate limits, audit log, quiz scoring | `cd apps/api && npm test` | 18 of 18 |
| Browser, with the real API and database: every screen in Arabic, French and English, light and dark; navigation, khatma, counters, quiz, challenges, sync, offline, roles, admin panel, ads off | `cd e2e && npm run build && npm test` | 43 of 43 |
| Real external services | `cd apps/mobile && npm run test:live` | 6 of 6 |
| Deployed server, from outside: accounts, sync between two devices, roles, account deletion, sign-in limit against forged addresses | `node scripts/check_server.mjs <address>` | 19 of 19 |
| Server image: build, start, open the public pages | `docker build .` | passed |

The live suite checks six verses of each reciter, every adhan and adhkar recording, weather, city search, 168 prayer times in seven cities against AlAdhan (within two minutes; Asr within three) and three Hijri dates. It runs again every Monday.

## Android emulator (Android 14, release APK)

`scripts/android_smoke.py` runs after every Android build and must pass before an APK is published. It goes through the first launch in Arabic, checks right-to-left layout, opens 15 screens, saves a card, restarts offline, and looks for crashes. It then kills the app's process, moves the clock to just before the first alarm Android holds, and waits for the alert.

An earlier run showed the alert 2 seconds after its time with the exact alarm permission, and still missing after 220 seconds without it. Android 14 leaves that permission off, so the first launch now asks for it and the home, alarms and notifications screens keep pointing it out.

The APK published as `preview-2aeb9ba` passed every step: the alert appeared 2 seconds after its time with the app's process gone, touching it opened the adhan screen, and the app pointed out the missing permission once it was withdrawn. The emulator runs without sound.

## iOS simulator

Commit 6b92daf was built for the simulator, opened and kept running on 23 December. The app changes after it only concern Android's exact alarm permission. The first screen was looked at; no other screen, alert or sound has been checked on iOS.

## Not covered

- Physical phones: see the checklist in PUBLISHING.md.
- Browser tests block third-party hosts, so sound and weather are covered by the live suite, not inside the app.
- `npm audit` reports advisories in the app's packages (`plist`, `minimatch`, `css-what`, `domutils`). They come through Expo's build tools and the SVG library, which only read files of this project. Update them with Expo.
- Religious content has had no scholar review: see CONTENT.md.
