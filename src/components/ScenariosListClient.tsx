"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Trash2, GitCompareArrows, Database, Plus } from "lucide-react";
import { formatINR } from "@/lib/estimator";
import { CopyButton } from "@/components/CopyButton";
import type { SavedScenario } from "@/lib/types";

interface ScenariosListClientProps {
  initialScenarios: SavedScenario[];
  databaseConfigured: boolean;
  initialError?: string | null;
}

export function ScenariosListClient({
  initialScenarios,
  databaseConfigured,
  initialError = null,
}: ScenariosListClientProps) {
  const [scenarios, setScenarios] = useState(initialScenarios);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {!databaseConfigured && (
        <div className="cw-card p-4 border-amber-200 bg-amber-50/80 flex items-start gap-3">
          <Database className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Cloud Postgres database not connected yet</p>
            <p>
              Set <code className="font-mono bg-amber-100 px-1 rounded">DATABASE_URL</code>{" "}
              in your environment variables (Neon or Supabase free tier — no card required). The{" "}
              <code className="font-mono bg-amber-100 px-1 rounded">scenarios</code> table is created automatically on first request.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {scenarios.length === 0 ? (
        <div className="cw-card p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">No saved scenarios yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create a workload estimate on the Advisor page and save it to get a shareable URL like{" "}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">/scenario/abc123</code>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-4 py-2 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Scenario
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenarios.map((scenario) => {
            const rec = scenario.estimate.recommendation;
            const sharePath = `/scenario/${scenario.id}`;
            return (
              <div key={scenario.id} className="cw-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={sharePath}
                        className="text-base font-semibold text-slate-900 hover:text-indigo-700 transition-colors truncate block"
                      >
                        {scenario.name}
                      </Link>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        ID: {scenario.id} ·{" "}
                        {new Date(scenario.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-500 uppercase">Cheapest</div>
                      <div className="font-mono font-bold text-emerald-700 text-sm">
                        {formatINR(rec.cheapestMonthlyTotal, 0)}/mo
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {rec.serviceModel}
                    </span>
                    <span className="font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {rec.deploymentModel}
                    </span>
                    <span className="font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {scenario.input.users} users
                    </span>
                    <span className="font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      Peak {scenario.estimate.elasticity.peakRps} req/s
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <Link
                      href={sharePath}
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Open
                    </Link>
                    <CopyButton
                      text={
                        typeof window !== "undefined"
                          ? `${window.location.origin}${sharePath}`
                          : sharePath
                      }
                      label="Share URL"
                    />
                    <Link
                      href={`/compare?a=${scenario.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                      <GitCompareArrows className="w-3 h-3" />
                      Compare
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(scenario.id)}
                    disabled={deletingId === scenario.id}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                    aria-label={`Delete ${scenario.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
