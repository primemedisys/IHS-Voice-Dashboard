# Clinic Desk · Voice Dashboard (React + Vite)

Staff dashboard for the clinic voice agent. It is a React/Vite port of the original single-file `voice.html`
and talks to the same admin API (`/staff/*`, `/appointments/*`).

## Run locally

```bash
npm install
cp .env.example .env     # optional: set VITE_API_BASE
npm run dev              # http://localhost:5173
```

Sign in with the admin key (`ADMIN_API_KEY` on the server) and the server address.

## Deploy with Docker

```bash
# production image (nginx serving the built app)
API_BASE=https://your-api.example.com PORT=8080 docker compose up -d --build

# or plain docker
docker build -t clinic-desk .
docker run -d -p 8080:80 -e API_BASE=https://your-api.example.com clinic-desk
```

Settings are read **at container start** (written to `/config.js`), so one image works for every environment:

| Variable            | Meaning                                                                           |
|---------------------|-----------------------------------------------------------------------------------|
| `API_BASE`          | Backend address. When set, the login screen hides the "Server address" field. When empty, users type it at login. `same-origin` = this host. |
| `SAME_ORIGIN_HOSTS` | Comma-separated hostnames that always use their own origin (e.g. `voice.indiahealthsystem.com`) |
| `REFRESH_MS`        | Auto-refresh interval, default `20000`                                            |

The backend must allow CORS from the dashboard's origin (or be served from the same origin).

Hot-reload in Docker: `docker compose -f docker-compose.dev.yml up`

## Structure

```
src/
  App.jsx            state, actions, layout (provides DashContext)
  api.js             fetch wrapper (X-API-Key, error handling)
  config.js          runtime/env config, saved server + key
  hooks/useDashboard data loading, 20s polling, per-person detail cache
  components/        Sidebar, PageHead, Login, People, Patients, Reminders, Outbound, Answers, AgentReplies
docker/              nginx.conf + runtime-config script
```

## Doctor-editable content (OPD)

- **OPD → Doctor answers** (`bot_config` key `doctor_answers`): add or edit approved injury guidance, procedures & cost, FAQs, restricted topics and the fallback line.
- **OPD → Agent replies** (`bot_config` key `fixed_replies`): edit every fixed agent reply in English / Hindi / Odia, add or remove wording variants, search by name or text, and save directly to the live row. All 46 required keys stay present; each variant is validated and placeholders `{age}`, `{name}`, `{slot}`, `{first_name}` must be kept where that reply uses them. Saves are versioned in `bot_config_history`; **Reload saved** picks up edits made elsewhere.
- Both pages use `GET/PUT /staff/config/{key}`. Verification, safety, consent and booking logic, outbound reminder stage scripts, and patient-specific instructions/Q&A are not edited here.
