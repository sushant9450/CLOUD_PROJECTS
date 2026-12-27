import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, GitCompareArrows, Calendar } from "lucide-react";
import { DatabaseNotConfiguredError, getScenarioById } from "@/lib/db";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { CopyButton } from "@/components/CopyButton";

export const dynamic = "force-dynamic";

interface ScenarioPageProps {
  params: Promise<{ id: string }>;
}

export default async function ScenarioDetailPage({ params }: ScenarioPageProps) {
  const { id } = await params;

  let scenario;
  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return (
        <div className="cw-card p-8 max-w-xl mx-auto text-center space-y-3">
          <h1 className="text-lg font-semibold text-slate-900">
            Database Not Configured
          </h1>
          <p className="text-sm text-slate-600">{err.message}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Advisor
          </Link>
        </div>
      );
    }
    throw err;
  }

  if (!scenario) {
    notFound();
  }

  const sharePath = `/scenario/${scenario.id}`;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Saved Scenarios
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {scenario.name}
            </h1>
            <span className="font-mono text-[11px] bg-slate-100 border border-slate-200 text-slate-600 rounded-md px-2 py-0.5">
              /scenario/{scenario.id}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Saved{" "}
            {new Date(scenario.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
            {" · "}
            {scenario.input.users} users · {scenario.input.storageGB} GB storage ·{" "}
            {scenario.input.dataOutGB} GB transfer out
          </p>
        </div>

        <div className="flex items-center gap-2">
          <CopyButton text={sharePath} label="Copy link path" />
          <Link
            href={`/compare?a=${scenario.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            Compare with another
          </Link>
        </div>
      </div>

      <ResultsDashboard estimate={scenario.estimate} />
    </div>
  );
}
