# CloudWise — Cloud Service-Model & Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** `<Your Full Name>` *(update in `src/config/cloudwise.ts` and here)*
- **Roll Number:** `<Your University Roll Number>` *(update in `src/config/cloudwise.ts` and env var `STUDENT_ROLL_NO`)*
- **Section:** `<CSE 1 / CSE 2 / CSE 3 / CSE AIML / CSE DS>`
- **Problem Chosen:** Problem 2 — CloudWise (Service-model and cost advisor)
- **Summary:** Cloud advisor recommending models, comparing ABES Cloud costs, and simulating 24-hour elastic scaling. *(13 words)*

---

## 2. System Parameters

All system parameters, rate-card prices, workload templates, and recommendation rules live in a **single config file**: [`src/config/cloudwise.ts`](src/config/cloudwise.ts).

| Parameter | Value | Code Constant |
| :--- | :--- | :--- |
| Target utilisation | `70%` per instance (`0.7`) | `SYSTEM_PARAMETERS.targetUtilisation` |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMETERS.minInstances` |
| Scale-up delay | `1 hour` (new instance serves traffic next hour) | `SYSTEM_PARAMETERS.scaleUpDelayHours` |
| Billing window | `30 days` (`720 hours`) | `SYSTEM_PARAMETERS.hoursPerMonth` |

Formula used in `src/lib/estimator.ts`:

```text
instances_needed(hour) = max(minInstances, ceil(req_per_sec / (instance_capacity * targetUtilisation)))
```

ABES Cloud fictional rate card values are stored in `ABES_RATE_CARD` inside the same file:
- IaaS VM Small (2 vCPU, 4 GB): ₹4/hr, 100 req/s
- IaaS VM Medium (4 vCPU, 8 GB): ₹8/hr, 200 req/s
- IaaS VM Large (8 vCPU, 16 GB): ₹16/hr, 400 req/s
- Reserved IaaS (any size): 40% off, charged for all 720 hours/month
- PaaS app instance: ₹6/hr, 150 req/s
- SaaS subscription: ₹150/user/month, unlimited capacity
- On-premise server (= VM Large): ₹2,40,000 one-time over 36 months + ₹3,000/month power & upkeep, 400 req/s
- Storage: ₹2/GB-month · Data transfer out: ₹5/GB

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture-diagram.svg)

*(Source file: `docs/architecture-diagram.svg` — export to PNG or PDF before uploading to the submission form.)*

| Layer | Technology & Provider | Service Model | Why this model fits |
| :--- | :--- | :--- | :--- |
| **Frontend (UI)** | Next.js 15 (React 19, Tailwind v4, Recharts) on **Vercel Hobby** | **PaaS** | Managed builds, global Edge CDN, HTTPS, and zero server patching or OS administration. |
| **Backend (API)** | Next.js App Router Route Handlers on **Vercel Serverless Functions** | **PaaS** (Serverless) | Stateless request handlers that scale to zero when idle and auto-scale horizontally under load. |
| **Database** | PostgreSQL (`pg`) on **Neon Free** (or **Supabase Free**) | **PaaS** (Managed DBaaS) | Persistent relational storage (`scenarios` table) survives redeploys and server restarts with automatic backups and TLS. |
| **Object Storage** | Not required | — | All scenarios and estimates are compact JSON payloads stored in Postgres. |
| **Source & CI/CD** | **GitHub** (Public repo) + Vercel Git integration | **SaaS** | Automated build & deploy on every push; injects `VERCEL_GIT_COMMIT_SHA` into `GET /health`. |
| **AI Bonus (Optional)** | **Hugging Face Inference API** (card-free token) | **SaaS** | Managed REST endpoint converting plain English to workload JSON (falls back transparently to a local heuristic parser when unset). |

**Deployment Model:** Public Cloud (multi-tenant free-tier managed services).
**Stateless Design:** No scenario data is stored in server memory or local disk; every saved scenario is read/written to PostgreSQL.

---

## 4. Proof of Zero Cost

Free-tier services used in this project:
1. **GitHub Free** — public repository hosting and commit history.
2. **Vercel Hobby (Free)** — frontend hosting + serverless API functions (~100 GB bandwidth, pauses at limit, never billed).
3. **Neon Free Postgres** (or **Supabase Free**) — 1 GB Postgres storage, scale-to-zero, no expiry, no card required.
4. **Hugging Face Free Inference API** *(optional)* — card-free token for plain-English workload parsing.

> **Zero-cost confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan (not even a free trial) was started.

---

## 5. Scaling to 800 Users

If all 800 students open CloudWise simultaneously:
- **What handles traffic smoothly:** The frontend assets (`/` and JS/CSS bundles) are static files served from Vercel's global CDN edge cache. Pure estimation math runs locally in the browser and is stateless on `POST /api/estimate`.
- **What fails first:** **Database connections on Neon/Supabase Free Postgres** if all 800 users click "Save Scenario" or load `/scenarios` at the exact same second. Free-tier Postgres has a low concurrent connection ceiling (and cold-starts briefly after 5 minutes of idle scale-to-zero), plus serverless functions can exhaust burst concurrency if each invocation opens a fresh TCP connection.
- **How elasticity handles it:**
  1. Vercel serverless functions automatically scale out horizontally across isolated containers to handle concurrent `POST /api/estimate` requests.
  2. Our `src/lib/db.ts` reuses a bounded connection pool (`max: 5`) across warm invocations.
  3. To sustain heavy 800-user write bursts in production, we would add **connection pooling (PgBouncer / Neon Pooler URL)**, cache public `/scenario/[id]` reads via **CDN / Cache-Control headers**, and enable **read replicas** or autoscaling compute units.

---

## 6. Setup and API

### Run locally

```bash
npm install
cp .env.example .env.local
# Add your Neon/Supabase Postgres DATABASE_URL inside .env.local (optional for estimation, required for saving)
npm run dev
```

Open `http://localhost:3000`.

### Environment variables (from `.env.example`)

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | For saving/loading scenarios | Neon or Supabase PostgreSQL connection string |
| `STUDENT_ROLL_NO` | Optional | Overrides roll number returned by `GET /health` |
| `COMMIT_SHA` | Optional | Overrides commit SHA (Vercel sets `VERCEL_GIT_COMMIT_SHA` automatically) |
| `HF_API_TOKEN` | Optional | Free Hugging Face token for AI workload auto-fill |
| `HF_MODEL` | Optional | Overrides default Hugging Face model |

### REST API endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Mandatory health check returning `{ "roll_no", "problem": 2, "commit" }` |
| `POST` | `/api/estimate` | Computes costs, recommendation, elasticity simulation, mixed plan, and break-even data |
| `GET` | `/api/scenarios` | Lists all saved scenarios from Postgres |
| `POST` | `/api/scenarios` | Saves a new scenario and returns its shareable `/scenario/{id}` URL |
| `GET` | `/api/scenarios/{id}` | Retrieves a specific saved scenario |
| `DELETE` | `/api/scenarios/{id}` | Deletes a saved scenario |
| `POST` | `/api/parse-workload` | Optional AI bonus: parses plain-English text into workload JSON |

Example `POST /api/estimate` call:

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Food Delivery Startup",
    "users": 350,
    "trafficCurve": [30,15,10,8,10,18,35,70,110,95,140,310,540,580,290,150,130,220,410,660,620,440,210,85],
    "storageGB": 120,
    "dataOutGB": 450,
    "osControlNeeded": false,
    "dataOnCampus": false,
    "iaasSize": "auto"
  }'
```

---

## 7. Important Links

- **Live Demo (Frontend):** `<https://your-cloudwise-app.vercel.app>`
- **Health Endpoint:** `<https://your-cloudwise-app.vercel.app/health>`
- **Public GitHub Repository:** `<https://github.com/<username>/cloudwise>`
- **Demo Video (2–3 min):** `<Unlisted YouTube or Google Drive URL with view access>`

---

## 8. Declaration

I declare that this project is my own individual submission for Cloud Hackathon 2026 (Fundamental Cloud Computing, 25VA302), built around the Problem 2 specification and zero-cost policy. I understand and can explain every file, formula, and deployment component in this repository.

- **AI tools used:** `<Declare any AI coding assistants used and what for — e.g., architecture scaffolding, UI components, and documentation drafting>`
#   C L O U D _ P R O J E C T S  
 