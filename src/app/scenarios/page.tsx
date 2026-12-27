import Link from "next/link";
import { Plus, GitCompareArrows } from "lucide-react";
import { isDatabaseConfigured, listScenarios } from "@/lib/db";
import { ScenariosListClient } from "@/components/ScenariosListClient";
import type { SavedScenario } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ScenariosPage() {
  const databaseConfigured = isDatabaseConfigured();
  let scenarios: SavedScenario[] = [];
  let initialError: string | null = null;

  if (databaseConfigured) {
    try {
      scenarios = await listScenarios(100);
    } catch (err) {
      initialError =
        err instanceof Error ? err.message : "Failed to load saved scenarios.";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Persisted in your stateless cloud PostgreSQL database. Every scenario has a permanent shareable URL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            Compare Two
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            New Scenario
          </Link>
        </div>
      </div>

      <ScenariosListClient
        initialScenarios={scenarios}
        databaseConfigured={databaseConfigured}
        initialError={initialError}
      />
    </div>
  );
}
