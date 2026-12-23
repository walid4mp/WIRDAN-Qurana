# Google Play declarations

Valid for this version, without an advertising SDK. Check them again whenever the app changes.

**Ads:** No. **Target audience:** 13 and over. **Category:** Books & Reference or Lifestyle. **Content rating:** no violence, sexual content, gambling or user-to-user communication. The leaderboard shows names people choose themselves, only if they opt in.

**Data safety** (when a server is configured)

| Data | Collected | Shared | Purpose | Optional |
|---|---|---|---|---|
| Name, email | Yes, only with an account | No | Account management | Yes |
| App activity (progress, quiz results) | Yes, only with an account | No | Sync, leaderboard | Yes |
| App interactions (screen counts) | Yes, not linked to a person | No | Analytics | No |
| Crash logs / diagnostics | Yes, not linked to a person | No | Fixing errors | No |
| Approximate location | Sent to Open-Meteo, rounded to about 1 km, only for the weather | Service provider | App functionality | Yes |
| Precise location | Used on the device only | No | Prayer times, Qibla | Yes |

Encrypted in transit: yes (host the API over HTTPS). Deletion: in the app and at `/account-deletion`. Without a server only the weather row applies.

**Exact alarms (`SCHEDULE_EXACT_ALARM`):** "Prayer times are exact, time-critical events chosen by the user. The app rings at the start of each prayer and for alarms the user sets, including while the phone is idle. The user grants the permission in system settings, and can switch every alert off."

**Foreground service, media playback:** "Continues Quran recitation started by the user when the screen is off, with a visible media notification."
