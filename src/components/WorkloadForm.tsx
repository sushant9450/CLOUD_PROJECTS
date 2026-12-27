"use client";

import { useState } from "react";
import { Sparkles, Loader2, Save, RotateCcw } from "lucide-react";
import { ABES_RATE_CARD, WORKLOAD_TEMPLATES, type IaaSSizeKey } from "@/config/cloudwise";
import { TrafficCurveEditor } from "@/components/TrafficCurveEditor";
import type { WorkloadInput } from "@/lib/types";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onSave: () => Promise<void>;
  saving: boolean;
  saveError: string | null;
  saveSuccessUrl: string | null;
}

export function WorkloadForm({
  value,
  onChange,
  onSave,
  saving,
  saveError,
  saveSuccessUrl,
}: WorkloadFormProps) {
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<{
    source: string;
    note: string;
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  function updateField<K extends keyof WorkloadInput>(
    key: K,
    nextVal: WorkloadInput[K]
  ) {
    onChange({ ...value, [key]: nextVal });
  }

  function applyTemplate(templateId: string) {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    onChange({
      name: tpl.name,
      description: tpl.tagline,
      users: tpl.users,
      storageGB: tpl.storageGB,
      dataOutGB: tpl.dataOutGB,
      osControlNeeded: tpl.osControlNeeded,
      dataOnCampus: tpl.dataOnCampus,
      iaasSize: tpl.iaasSize,
      trafficCurve: [...tpl.trafficCurve],
    });
    setAiStatus(null);
    setAiError(null);
  }

  async function handleAiParse() {
    if (aiPrompt.trim().length < 5) {
      setAiError("Describe your workload in at least 5 characters.");
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setAiStatus(null);

    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Could not parse description.");
        return;
      }
      onChange(data.workload);
      setAiStatus({
        source: data.source === "huggingface" ? "Hugging Face AI" : "Local Parser",
        note: data.note,
      });
    } catch {
      setAiError("Network error while parsing workload description.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="no-print space-y-4">
      {/* Optional AI Bonus Quick-Fill */}
      <div className="cw-card p-4 bg-gradient-to-br from-indigo-50/70 via-white to-white border-indigo-100">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Describe workload in plain English</span>
          </div>
          <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-100/80 rounded-full px-2 py-0.5">
            AI Bonus
          </span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAiParse();
              }
            }}
            placeholder='e.g. "College ERP for 800 students, 250 GB storage, data must stay on campus"'
            className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={handleAiParse}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-medium shrink-0 cursor-pointer transition-colors"
          >
            {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Auto-fill
          </button>
        </div>
        {aiError && <p className="text-[11px] text-rose-600 mt-1.5">{aiError}</p>}
        {aiStatus && (
          <p className="text-[11px] text-slate-600 mt-1.5">
            <span className="font-semibold text-indigo-700">{aiStatus.source}:</span>{" "}
            {aiStatus.note}
          </p>
        )}
      </div>

      {/* Main Workload Configuration Form */}
      <div className="cw-card p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Workload Inputs</h2>
          <button
            type="button"
            onClick={() => applyTemplate("college-erp")}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        {/* Preset templates */}
        <div>
          <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wide mb-1.5">
            Quick templates
          </span>
          <div className="flex flex-wrap gap-1.5">
            {WORKLOAD_TEMPLATES.map((tpl) => {
              const isSelected = value.name === tpl.name;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className={`text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tpl.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scenario name */}
        <label className="block">
          <span className="block text-xs font-medium text-slate-700 mb-1">
            Scenario name
          </span>
          <input
            type="text"
            value={value.name}
            onChange={(e) => updateField("name", e.target.value)}
            placeholder="e.g. ABES Incubation Food App"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </label>

        {/* Numeric inputs */}
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Users</span>
            <input
              type="number"
              min={1}
              max={1000000}
              value={value.users}
              onChange={(e) =>
                updateField("users", Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Storage (GB)
            </span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={value.storageGB}
              onChange={(e) =>
                updateField("storageGB", Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Data out (GB)
            </span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={value.dataOutGB}
              onChange={(e) =>
                updateField("dataOutGB", Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </label>
        </div>

        {/* IaaS VM Size selector */}
        <label className="block">
          <span className="block text-xs font-medium text-slate-700 mb-1">
            IaaS VM size for simulation
          </span>
          <select
            value={value.iaasSize}
            onChange={(e) =>
              updateField("iaasSize", e.target.value as "auto" | IaaSSizeKey)
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          >
            <option value="auto">Auto-select cheapest VM size</option>
            {(Object.keys(ABES_RATE_CARD.iaas) as IaaSSizeKey[]).map((key) => {
              const vm = ABES_RATE_CARD.iaas[key];
              return (
                <option key={key} value={key}>
                  {vm.label} — {vm.specs} · ₹{vm.hourlyRate}/hr · {vm.capacityRps} req/s
                </option>
              );
            })}
          </select>
        </label>

        {/* Toggles */}
        <div className="space-y-2.5 pt-1">
          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={value.osControlNeeded}
              onChange={(e) => updateField("osControlNeeded", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <div className="text-sm font-medium text-slate-900">
                OS-level control required
              </div>
              <div className="text-[11px] text-slate-500">
                Need root access, custom Linux packages, or kernel tuning
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={value.dataOnCampus}
              onChange={(e) => updateField("dataOnCampus", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <div className="text-sm font-medium text-slate-900">
                Data must stay on campus
              </div>
              <div className="text-[11px] text-slate-500">
                Regulatory or college residency rule for sensitive records
              </div>
            </div>
          </label>
        </div>

        {/* 24-hour Traffic Curve */}
        <div className="pt-2 border-t border-slate-100">
          <span className="block text-xs font-medium text-slate-700 mb-2">
            24-hour traffic curve (req/s)
          </span>
          <TrafficCurveEditor
            values={value.trafficCurve}
            onChange={(curve) => updateField("trafficCurve", curve)}
          />
        </div>

        {/* Save scenario button */}
        <div className="pt-2 space-y-2">
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium py-2.5 px-4 transition-colors cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving to cloud database…
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Scenario &amp; Get Shareable Link
              </>
            )}
          </button>

          {saveError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {saveError}
            </div>
          )}

          {saveSuccessUrl && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 flex items-center justify-between gap-2">
              <span>Scenario saved to cloud Postgres!</span>
              <a
                href={saveSuccessUrl}
                className="font-semibold text-emerald-700 underline underline-offset-2 shrink-0"
              >
                Open {saveSuccessUrl}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
