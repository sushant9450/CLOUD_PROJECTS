import { isDatabaseConfigured, listScenarios } from "@/lib/db";
import { CompareClient } from "@/components/CompareClient";
import type { SavedScenario } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ComparePageProps {
  searchParams: Promise<{ a?: string; b?: string }>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = await searchParams;
  let savedScenarios: SavedScenario[] = [];

  if (isDatabaseConfigured()) {
    try {
      savedScenarios = await listScenarios(100);
    } catch {
      savedScenarios = [];
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Side-by-Side Scenario Comparison
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Compare recommendations, 30-day ABES Cloud costs, over-provisioning waste, and SLA breach hours between any two workloads.
        </p>
      </div>

      <CompareClient
        savedScenarios={savedScenarios}
        initialA={params.a}
        initialB={params.b}
      />
    </div>
  );
}
