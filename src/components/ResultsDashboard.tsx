"use client";

import Link from "next/link";
import {
  Printer,
  ArrowRight,
  Cpu,
  ShieldCheck,
  TrendingDown,
  Gauge,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { formatINR } from "@/lib/estimator";
import { CostComparisonChart } from "@/components/CostComparisonChart";
import { ElasticityChart } from "@/components/ElasticityChart";
import { MixedPlanCard } from "@/components/MixedPlanCard";
import { BreakEvenChart } from "@/components/BreakEvenChart";
import type { EstimateResult } from "@/lib/types";

interface ResultsDashboardProps {
  estimate: EstimateResult;
  compactTop?: boolean;
  showPrintButton?: boolean;
}

const SERVICE_BADGE_STYLE: Record<string, string> = {
  IaaS: "bg-indigo-100 text-indigo-800 border-indigo-200",
  PaaS: "bg-sky-100 text-sky-800 border-sky-200",
  SaaS: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

const DEPLOY_BADGE_STYLE: Record<string, string> = {
  Public: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Private: "bg-slate-200 text-slate-800 border-slate-300",
  Hybrid: "bg-amber-100 text-amber-800 border-amber-200",
  Community: "bg-violet-100 text-violet-800 border-violet-200",
};

export function ResultsDashboard({
  estimate,
  showPrintButton = true,
}: ResultsDashboardProps) {
  const { recommendation, elasticity, parametersUsed, iaasComparison } = estimate;

  return (
    <div className="space-y-5">
      {/* Print-only Report Header */}
      <div className="print-only border-b-2 border-slate-900 pb-3 mb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          CloudWise Scenario Report — {estimate.input.name}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          ABES Cloud Hackathon 2026 (Problem 2) · Users: {estimate.input.users} · Storage:{" "}
          {estimate.input.storageGB} GB · Data out: {estimate.input.dataOutGB} GB · OS control:{" "}
          {estimate.input.osControlNeeded ? "Yes" : "No"} · On-campus:{" "}
          {estimate.input.dataOnCampus ? "Yes" : "No"}
        </p>
      </div>

      {/* Recommendation Hero Card */}
      <div className="cw-card p-5 border-indigo-200/80 bg-gradient-to-br from-white via-white to-indigo-50/40">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              Recommended Cloud Architecture
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
              {estimate.input.name || "Untitled Workload"}
            </h2>
          </div>

          <div className="no-print flex items-center gap-2">
            <Link
              href="/how-we-decide"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg px-2.5 py-1.5 transition-colors"
            >
              How we decide
              <ArrowRight className="w-3 h-3" />
            </Link>
            {showPrintButton && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Export PDF
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Cpu className="w-3.5 h-3.5" />
                Service Model
              </span>
              <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">
                Rule {recommendation.serviceRuleId}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center text-lg font-bold px-3 py-0.5 rounded-lg border ${
                  SERVICE_BADGE_STYLE[recommendation.serviceModel]
                }`}
              >
                {recommendation.serviceModel}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
              {recommendation.serviceReason}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5" />
                Deployment Model
              </span>
              <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">
                Rule {recommendation.deploymentRuleId}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center text-lg font-bold px-3 py-0.5 rounded-lg border ${
                  DEPLOY_BADGE_STYLE[recommendation.deploymentModel]
                }`}
              >
                {recommendation.deploymentModel}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
              {recommendation.deploymentReason}
            </p>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="cw-card p-4">
          <div className="text-[11px] font-medium text-slate-500">Lowest Monthly Cost</div>
          <div className="font-mono text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatINR(recommendation.cheapestMonthlyTotal, 0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {recommendation.cheapestOptionLabel}
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <Gauge className="w-3.5 h-3.5 text-indigo-500" />
            Over-Provisioning Waste
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {elasticity.overProvisioningWastePct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            if fixed for peak ({elasticity.peakInstances} VMs)
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
            Saved by Elasticity
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatINR(elasticity.moneySavedByScaling, 0)}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
            {elasticity.moneySavedByScalingPct.toFixed(1)}% lower compute/mo
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
            {elasticity.slaBreachHoursCount > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            )}
            SLA Breach Hours
          </div>
          <div
            className={`font-mono text-xl font-bold mt-1 tabular-nums ${
              elasticity.slaBreachHoursCount > 0 ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            {elasticity.slaBreachHoursCount} hr{elasticity.slaBreachHoursCount === 1 ? "" : "s"}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            from {parametersUsed.scaleUpDelayHours}h scale-up delay
          </div>
        </div>
      </div>

      {/* Monthly Cost Comparison (Compute, Storage, Transfer separately) */}
      <div className="cw-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              30-Day Monthly Cost Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Breakdown across compute, storage (₹2/GB-mo), and data transfer out (₹5/GB) using the ABES Cloud rate card
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {iaasComparison.map((vm) => (
              <span
                key={vm.size}
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  vm.selected
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold"
                    : "bg-slate-50 text-slate-500 border-slate-200"
                }`}
              >
                {vm.size}: {formatINR(vm.onDemandMonthlyCompute, 0)}
              </span>
            ))}
          </div>
        </div>
        <CostComparisonChart estimate={estimate} />
      </div>

      {/* Elasticity Simulator */}
      <div className="cw-card p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            24-Hour Elasticity Simulator
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Formula: <span className="font-mono text-slate-700">ceil(req/s ÷ (capacity × {parametersUsed.targetUtilisation}))</span>, minimum {parametersUsed.minInstances} instance at every hour
          </p>
        </div>
        <ElasticityChart
          elasticity={elasticity}
          scaleUpDelayHours={parametersUsed.scaleUpDelayHours}
          targetUtilisation={parametersUsed.targetUtilisation}
        />
      </div>

      {/* Bonus Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <MixedPlanCard mixedPlan={estimate.mixedPlan} />
        <BreakEvenChart breakEven={estimate.breakEven} />
      </div>
    </div>
  );
}
