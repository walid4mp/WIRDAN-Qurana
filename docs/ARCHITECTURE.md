# Architecture

```
apps/mobile/src
  app/    screens (Expo Router)          ui/    theme, components, artwork
  lib/    logic without UI: prayer, hijri, schedule, quran, quiz, store, sync, api
  data/   sealed content (JSON + checksums)     ads/   isolated ad module
apps/api/src
  routes/ account, public, admin, pages    schemas.ts  validation    security.ts  passwords, tokens
```

**Offline first.** Everything a person does is stored on the device (`lib/store.ts`, AsyncStorage). An account only adds a synced copy. Two devices are merged field by field (`lib/sync.ts`): progress from both is kept, and this device's preferences win. A version number detects concurrent writes.

**Alerts.** `lib/schedule.ts` computes the coming alerts as plain data; `lib/notifications.ts` hands them to the system. Prayer alerts use Android alarm-clock alarms, so they fire in Doze; if exact alarms are not allowed the app says so. iOS keeps at most 64 pending alerts, so the window there is about a week for five prayers and it is extended each time the app opens and by a background task. iOS notification sounds are limited to 30 seconds, so the full adhan plays after the alert is opened.

## Security

- Passwords: scrypt with a random salt. Minimum 10 characters.
- Access tokens last 15 minutes and carry a version; changing a password, disabling an account or changing its role invalidates them at once. Refresh tokens rotate, are stored only as hashes, and reuse of an old one ends the session.
- Role and status are read from the database on each request, never from the token.
- `admin`: users (ordinary accounts only), content, translations, errors, statistics. `super_admin`: also roles, account deletion, ad settings, audit log. Role changes, deletions and ad settings ask for the password again. The last Super Admin cannot be removed.
- The audit log is append-only, enforced by a database trigger.
- The admin panel keeps its refresh token in an HttpOnly, SameSite=Strict cookie and its access token in memory. Strict CSP, no inline scripts.
- Rate limits per address, plus a per-account limit on failed logins held in memory: run one API instance, or move both to Redis first.
- Leaderboard points are computed by the server from the answers, once per question and day, at most 60 questions a day. Since answers ship inside the app for offline use, a determined person can still look them up; treat the ranking as friendly.
- Mobile tokens live in Keychain / Keystore. No secret is stored in the repository or the app.

## Data collected

With no account: nothing personal. With a server configured, the app sends anonymous daily counts of opened screens and error reports (deleted after 90 days). The device position never leaves the phone, except rounded to about 1 km when asking for the weather.
