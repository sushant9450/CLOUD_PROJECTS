"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Layers } from "lucide-react";
import { formatINR } from "@/lib/estimator";
import type { MixedPlanResult } from "@/lib/types";

interface MixedPlanCardProps {
  mixedPlan: MixedPlanResult;
}

export function MixedPlanCard({ mixedPlan }: MixedPlanCardProps) {
  const data = mixedPlan.candidates.map((c) => ({
    label: `${c.reservedBase}R`,
    reservedBase: c.reservedBase,
    computeTotal: c.computeTotal,
    reservedCost: c.reservedCost,
    burstCost: c.onDemandBurstCost,
    isOptimal: c.reservedBase === mixedPlan.optimalReservedBase,
  }));

  return (
    <div className="cw-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">
              Optimal Mixed Plan
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full px-2 py-0.5">
              Bonus
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Reserved base instances (40% off, 720 hrs) + on-demand burst VMs for peaks
          </p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[11px] text-slate-500">Best Mix</div>
          <div className="font-mono font-bold text-indigo-700 text-lg">
            {mixedPlan.optimalReservedBase} Reserved
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
          <div className="text-[11px] text-slate-500">Mixed Compute</div>
          <div className="font-mono font-semibold text-slate-900 text-sm mt-0.5">
            {formatINR(mixedPlan.computeTotal, 0)}
          </div>
        </div>
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
          <div className="text-[11px] text-emerald-700">vs On-Demand</div>
          <div className="font-mono font-semibold text-emerald-800 text-sm mt-0.5">
            {mixedPlan.savingsVsOnDemand >= 0 ? "Save " : "+"}
            {formatINR(Math.abs(mixedPlan.savingsVsOnDemand), 0)}
          </div>
        </div>
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
          <div className="text-[11px] text-emerald-700">vs All-Reserved</div>
          <div className="font-mono font-semibold text-emerald-800 text-sm mt-0.5">
            {mixedPlan.savingsVsReserved >= 0 ? "Save " : "+"}
            {formatINR(Math.abs(mixedPlan.savingsVsReserved), 0)}
          </div>
        </div>
      </div>

      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
              }
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatINR(value, 0), name]}
              labelFormatter={(label: string) => `Reserved Base: ${label.replace("R", "")} VM(s)`}
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="computeTotal" name="Monthly Compute" radius={[6, 6, 0, 0]}>
              {data.map((entry, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={entry.isOptimal ? "#059669" : "#94a3b8"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[11px] text-slate-500">
        Evaluates every split from <span className="font-mono">0</span> to{" "}
        <span className="font-mono">{mixedPlan.peakInstances}</span> reserved VMs (green bar = lowest monthly compute bill).
      </p>
    </div>
  );
}
