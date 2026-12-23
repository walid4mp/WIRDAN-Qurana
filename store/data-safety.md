# Google Play declarations

Written from the code of version 1.0.0 (2). Check it again whenever the app changes. The full map from data to code is in `WIRDAN_COMPLETE_RELEASE/DOCUMENTATION/PRIVACY_DATA_MAP.md`.

**Ads:** No. **Target audience:** 13 and over. **Category:** Books & Reference or Lifestyle. **Content rating:** no violence, sexual content, gambling or user-to-user communication. The leaderboard shows names people choose themselves, only if they opt in.

## Data safety

| Play data type | Collected | Shared | Linked to a person | Purpose | Optional |
|---|---|---|---|---|---|
| Personal info: name, email address | Yes, only with an account | No | Yes | Account management, app functionality | Yes |
| Personal info: political or religious beliefs | Yes, only with an account: the synced log of prayer, fasting and adhkar can reveal them | No | Yes | App functionality (sync) | Yes |
| App activity: other actions (progress, quiz results, saved cards) | Yes, only with an account | No | Yes | App functionality (sync, leaderboard) | Yes |
| App activity: app interactions (count per screen and day) | Yes | No | No | Analytics | No |
| App info and performance: crash logs, diagnostics | Yes | No | No | Fixing errors | No |
| Location: approximate | Yes: rounded to about 1 km for the weather (Open-Meteo), and in the synced settings of an account | No, processed by a service provider | Only with an account | App functionality | Yes |
| Location: precise | No: used on the device only | No | – | Prayer times, Qibla | – |

- Encrypted in transit: yes.
- Users can ask for deletion: yes, in the app (Settings, Account, Privacy, Delete account) and at https://whsto.com/apps/wirdan/delete-account/
- IP addresses reach the server and the audio and weather services with every request; they are not stored with user data.

## Permission declarations

**Exact alarms (`SCHEDULE_EXACT_ALARM`):** "Prayer times are exact, time-critical events chosen by the user. The app rings at the start of each prayer and for alarms the user sets, including while the phone is idle. The user grants the permission in system settings, and can switch every alert off."

**Foreground service, media playback:** "Continues Quran recitation started by the user when the screen is off, with a visible media notification."
