import { Code2 } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";

const SAMPLE_REQUEST = `{
  "name": "Food Delivery Startup",
  "users": 350,
  "trafficCurve": [30,15,10,8,10,18,35,70,110,95,140,310,540,580,290,150,130,220,410,660,620,440,210,85],
  "storageGB": 120,
  "dataOutGB": 450,
  "osControlNeeded": false,
  "dataOnCampus": false,
  "iaasSize": "auto"
}`;

const ENDPOINTS = [
  {
    method: "GET",
    path: "/health",
    description:
      "Mandatory evaluator health check returning roll number, problem number (2), and deployed git commit SHA.",
    response: `{ "roll_no": "2300320100000", "problem": 2, "commit": "a1b2c3d" }`,
  },
  {
    method: "POST",
    path: "/api/estimate",
    description:
      "Takes a workload JSON object and returns the complete 30-day cost breakdown (compute, storage, transfer), recommendation, elasticity simulation, optimal mixed plan, and break-even data.",
    response: `{ "input": {...}, "costs": { "onDemandIaaS": {...}, "reservedIaaS": {...}, "mixedIaaS": {...}, "paas": {...}, "saas": {...}, "onPremise": {...} }, "elasticity": {...}, "mixedPlan": {...}, "breakEven": {...}, "recommendation": {...} }`,
  },
  {
    method: "GET",
    path: "/api/scenarios",
    description:
      "Lists all saved scenarios from the stateless PostgreSQL database (Neon / Supabase).",
    response: `{ "scenarios": [...], "databaseConfigured": true }`,
  },
  {
    method: "POST",
    path: "/api/scenarios",
    description:
      "Validates workload JSON, computes estimate server-side, persists to Postgres, and returns a shareable /scenario/{id} URL.",
    response: `{ "scenario": { "id": "a1b2c3d4e5f6", ... }, "shareUrl": "/scenario/a1b2c3d4e5f6" }`,
  },
  {
    method: "GET",
    path: "/api/scenarios/{id}",
    description: "Fetches a single saved scenario by ID.",
    response: `{ "scenario": { "id": "...", "name": "...", "input": {...}, "estimate": {...}, "createdAt": "..." } }`,
  },
  {
    method: "DELETE",
    path: "/api/scenarios/{id}",
    description: "Deletes a saved scenario by ID from Postgres.",
    response: `{ "deleted": true, "id": "..." }`,
  },
  {
    method: "POST",
    path: "/api/parse-workload",
    description:
      "Optional AI Bonus: turns a plain-English workload description into structured JSON using Hugging Face free Inference API (or transparent local parser if HF_API_TOKEN is unset).",
    response: `{ "workload": {...}, "source": "huggingface" | "local-heuristic", "note": "..." }`,
  },
];

export default function ApiDocsPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
          <Code2 className="w-6 h-6 text-indigo-600" />
          REST API Reference
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Stateless Next.js serverless API routes powered by the same deterministic engine as the UI.
        </p>
      </div>

      {/* Example curl */}
      <div className="cw-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Sample <code className="font-mono">POST /api/estimate</code> Request
          </h2>
          <CopyButton
            text={`curl -X POST http://localhost:3000/api/estimate -H "Content-Type: application/json" -d '${SAMPLE_REQUEST.replace(/\n\s*/g, " ")}'`}
            label="Copy curl"
          />
        </div>
        <pre className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
          {SAMPLE_REQUEST}
        </pre>
      </div>

      {/* Endpoint list */}
      <div className="space-y-3">
        {ENDPOINTS.map((ep) => (
          <div key={`${ep.method}-${ep.path}`} className="cw-card p-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${
                  ep.method === "GET"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : ep.method === "POST"
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {ep.method}
              </span>
              <code className="font-mono text-sm font-semibold text-slate-900">
                {ep.path}
              </code>
            </div>
            <p className="text-xs text-slate-600">{ep.description}</p>
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-[11px] text-slate-700 overflow-x-auto">
              {ep.response}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
