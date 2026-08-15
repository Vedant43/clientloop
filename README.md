# ClientLoop

Freelancer project tracker — time tracking, live client link, AI progress summary, invoicing.

## Status

| Day | Feature | Status |
|---|---|---|
| 1 | Repo scaffold, Drizzle schema, auth | ✅ Built |
| 2 | Project + Task CRUD, kanban UI | ✅ Built |
| 3 | Time tracker (start/stop) | ✅ Built |
| 4 | Public client view + Socket.io live updates | 🟡 Stubbed (GET route + Socket.io room join wired; emit-on-change not connected to routes) |
| 5 | AI progress summary (Claude API) | 🟡 Stubbed (route returns placeholder; needs `ANTHROPIC_API_KEY`) |
| 6 | Invoice PDF + Razorpay payment link + webhook | 🟡 Stubbed (invoice row created; PDF/Puppeteer + Razorpay not wired) |
| 7 | Polish, deploy, dogfood | ⬜ Not started |

## Run locally

```bash
# 1. Postgres
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env   # fill DATABASE_URL, JWT_SECRET
npm install
npm run db:generate && npm run db:migrate
npm run dev             # http://localhost:4000

# 3. Frontend
cd ../frontend
npm install
npm run dev              # http://localhost:5173
```

## To finish Day 4–6

1. **AI summary** — add `ANTHROPIC_API_KEY` to `backend/.env`, uncomment the fetch block in `src/routes/stubs.ts`.
2. **Invoice PDF** — add `puppeteer` to backend deps, render an HTML invoice template, save to disk/S3, set `pdfUrl`.
3. **Razorpay** — add `RAZORPAY_KEY_ID`/`SECRET`, create payment link via Razorpay SDK in the invoice route, verify signature in `/api/webhooks/razorpay`.
4. **Live client view** — call `io.to(magicLinkToken).emit("board:update", ...)` inside the task/timelog PATCH/POST handlers; frontend needs a `/view/:token` page (not yet built) that subscribes via `socket.io-client`.

## Not included in this pass (flag before deploying)

- No rate limiting / brute-force protection on `/api/auth/login`.
- No input sanitization beyond zod schema validation.
- Magic-link tokens are unguessable (nanoid 24) but **not expiring** — add TTL if clients shouldn't have permanent access.
- No email delivery for magic links yet (manual copy/paste for now).
