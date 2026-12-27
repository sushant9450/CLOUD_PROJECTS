"use client";

import { useMemo, useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/config/cloudwise";
import { estimateWorkload } from "@/lib/estimator";
import { WorkloadForm } from "@/components/WorkloadForm";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import type { WorkloadInput } from "@/lib/types";

const DEFAULT_TEMPLATE = WORKLOAD_TEMPLATES[0];

const INITIAL_WORKLOAD: WorkloadInput = {
  name: DEFAULT_TEMPLATE.name,
  description: DEFAULT_TEMPLATE.tagline,
  users: DEFAULT_TEMPLATE.users,
  storageGB: DEFAULT_TEMPLATE.storageGB,
  dataOutGB: DEFAULT_TEMPLATE.dataOutGB,
  osControlNeeded: DEFAULT_TEMPLATE.osControlNeeded,
  dataOnCampus: DEFAULT_TEMPLATE.dataOnCampus,
  iaasSize: DEFAULT_TEMPLATE.iaasSize,
  trafficCurve: [...DEFAULT_TEMPLATE.trafficCurve],
};

export function AdvisorWorkspace() {
  const [workload, setWorkload] = useState<WorkloadInput>(INITIAL_WORKLOAD);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccessUrl, setSaveSuccessUrl] = useState<string | null>(null);

  // Instant live calculation using the exact same deterministic engine as POST /api/estimate
  const estimate = useMemo(() => estimateWorkload(workload), [workload]);

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaveSuccessUrl(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Could not save scenario.");
        return;
      }
      setSaveSuccessUrl(data.shareUrl);
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Service-Model &amp; Cloud Cost Advisor
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Model your startup&apos;s traffic curve, get a transparent IaaS / PaaS / SaaS &amp; deployment recommendation, compare 30-day ABES Cloud costs, and inspect 24-hour elastic scaling.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            70% target · 1h scale delay
          </span>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-20 no-print">
          <WorkloadForm
            value={workload}
            onChange={setWorkload}
            onSave={handleSave}
            saving={saving}
            saveError={saveError}
            saveSuccessUrl={saveSuccessUrl}
          />
        </div>
        <div className="lg:col-span-8 print-full-width min-w-0">
          <ResultsDashboard estimate={estimate} />
        </div>
      </div>
    </div>
  );
}
