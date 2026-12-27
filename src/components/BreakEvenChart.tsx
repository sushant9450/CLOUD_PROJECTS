"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { formatINR } from "@/lib/estimator";
import type { BreakEvenSummary } from "@/lib/types";

interface BreakEvenChartProps {
  breakEven: BreakEvenSummary;
}

function formatMonthBadge(month: number | null): string {
  return month === null ? "> 60 mo" : `Month ${month}`;
}

export function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  return (
    <div className="cw-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">
              On-Premise Break-Even Analysis
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full px-2 py-0.5">
              Bonus
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Cumulative cash outlay: {breakEven.onPremiseServers} server{breakEven.onPremiseServers > 1 ? "s" : ""} (
            {formatINR(breakEven.onPremiseUpfrontCost, 0)} upfront +{" "}
            {formatINR(breakEven.onPremiseMonthlyUpkeep, 0)}/mo upkeep)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
          <div className="text-[10px] text-slate-500">vs On-Demand</div>
          <div className="font-mono font-semibold text-slate-900 text-xs mt-0.5">
            {formatMonthBadge(breakEven.vsOnDemandMonth)}
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
          <div className="text-[10px] text-slate-500">vs Reserved</div>
          <div className="font-mono font-semibold text-slate-900 text-xs mt-0.5">
            {formatMonthBadge(breakEven.vsReservedMonth)}
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
          <div className="text-[10px] text-slate-500">vs Mixed Plan</div>
          <div className="font-mono font-semibold text-slate-900 text-xs mt-0.5">
            {formatMonthBadge(breakEven.vsMixedMonth)}
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
          <div className="text-[10px] text-slate-500">vs PaaS</div>
          <div className="font-mono font-semibold text-slate-900 text-xs mt-0.5">
            {formatMonthBadge(breakEven.vsPaasMonth)}
          </div>
        </div>
      </div>

      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={breakEven.series}
            margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
              tickFormatter={(m: number) => `M${m}`}
              interval={5}
            />
            <YAxis
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 100000 ? `₹${(v / 100000).toFixed(0)}L` : `₹${(v / 1000).toFixed(0)}k`
              }
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatINR(value, 0), name]}
              labelFormatter={(m: number) => `Month ${m}`}
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }} />
            <Line
              type="monotone"
              dataKey="onPremise"
              name="On-Premise"
              stroke="#0f172a"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="onDemandIaaS"
              name="On-Demand IaaS"
              stroke="#4f46e5"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="mixedIaaS"
              name="Mixed IaaS"
              stroke="#059669"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="paas"
              name="PaaS"
              stroke="#0ea5e9"
              strokeWidth={1.8}
              strokeDasharray="4 4"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[11px] text-slate-500">
        On-premise becomes cheaper where the black line dips below a cloud line over the {breakEven.horizonMonths}-month horizon.
      </p>
    </div>
  );
}
