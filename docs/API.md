# API

Base: `/v1`. JSON in and out. Errors: `{"error": "code"}`; `invalid_input` adds `issues`. Send `Authorization: Bearer <access>` where marked 🔒.

| Method and path | Body → answer |
|---|---|
| `POST /auth/register` | `{email, password, name?}` → `{user, access, refresh}`; `email_taken` |
| `POST /auth/login` | `{email, password}` → same; `invalid_credentials`, `account_disabled` |
| `POST /auth/refresh` | `{refresh}` → `{access, refresh}` |
| `POST /auth/logout` | `{refresh}` → 204 |
| `POST /auth/forgot` | `{email}` → 204 whether or not the account exists; `email_not_configured` |
| `POST /auth/reset` | `{email, code, password}` → 204; `invalid_code` |
| 🔒 `GET /me`, `PATCH /me` | `{name?, showOnBoard?}` → `{user}` |
| 🔒 `POST /me/password` | `{current, password}` → new tokens; other sessions end |
| 🔒 `DELETE /me` | `{password, lang?}` → `{ref, status: "completed"}`, immediate and permanent |
| `POST /deletion-requests` | `{email, password?, confirm: true, lang?}`. Right password → 200 `{ref, status: "completed"}`. No password → 202 `{ref, status: "pending", codeSent}`, the same whether or not the account exists. `invalid_credentials`, `already_requested`, `last_super_admin` |
| `POST /deletion-requests/:ref/confirm` | `{code}` from the email → `{ref, status}`; `invalid_code` |
| `GET /deletion-requests/:ref` | → `{ref, status, reason, createdAt, closedAt}`; status is `pending processing completed rejected` |
| 🔒 `GET /sync` | → `{version, data}` |
| 🔒 `PUT /sync` | `{baseVersion, data}` → `{version}`; 409 `conflict`; 1 MB at most |
| `GET /content` | Published content, ad settings, translations. Supports ETag |
| `GET /media/:id` | Image |
| 🔒 `POST /quiz/results` | `{id, mode, day, answers: [{id, choice}]}` → `{points, correct}`; repeating an `id` is harmless |
| 🔒 `GET /leaderboard?period=week\|month\|all` | → `{rows: [{rank, name, points, me}]}` |
| `POST /events` | `{screens: {"/quran": 3}}` → 204 |
| `POST /errors` | `{message, stack, screen?}` → 204 |

`choice` is the index in the stored options (0 is correct); for true/false 1 is true, 0 is false; −1 means unanswered.

## Administration (`/v1/admin`)

`POST /session`, `POST /session/refresh`, `DELETE /session` need the header `X-Wirdan-Admin: 1` and use a cookie. Everything else needs a bearer token with the role shown.

| Path | Role |
|---|---|
| `GET /stats`, `GET /sources`, `GET /ads`, `GET /errors`, `POST /errors/:id` | admin |
| `GET /users?q&role&page`, `POST /users/:id/status`, `POST /users/:id/reset-code` | admin (staff accounts: super_admin) |
| `POST /users/:id/role`, `POST /users/:id/delete` | super_admin + password |
| `GET /content/:kind`, `PUT` and `DELETE /content/:kind/:id`, `POST /media` | admin |
| `PUT /ads` | super_admin + password |
| `GET /riwayat` | admin |
| `PUT /riwayat/countries`, `POST /riwayat/warsh/approve`, `POST /riwayat/warsh/revoke` | super_admin + password |
| `GET /deletions`, `POST /deletions/:id/approve` (password), `POST /deletions/:id/reject` | super_admin |
| `GET /audit?page` | super_admin |

`kind`: `question category challenge article announcement card reciter translation`. Texts are `[Arabic, French, English]`. A `reciter` states its `riwaya` and cannot be published without `verified: { by, note }`. `GET /v1/content` lists Warsh reciters apart, in `warshReciters`, and gives the approved text fingerprint and the Warsh countries in `riwayat`.

Other: `GET /health`, and public pages `/privacy`, `/terms`, `/sources`, `/account-deletion` (`?lang=ar|fr|en`).
