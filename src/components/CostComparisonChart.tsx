"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award } from "lucide-react";
import { formatINR } from "@/lib/estimator";
import type { CostOptionBreakdown, EstimateResult } from "@/lib/types";

interface CostComparisonChartProps {
  estimate: EstimateResult;
}

export function CostComparisonChart({ estimate }: CostComparisonChartProps) {
  const { costs, recommendation } = estimate;

  const chartData = costs.list.map((item) => ({
    name: item.shortLabel,
    Compute: item.compute,
    Storage: item.storage,
    Transfer: item.transfer,
    total: item.total,
  }));

  return (
    <div className="space-y-5">
      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 12, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: "#475569", fontSize: 11 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
              interval={0}
            />
            <YAxis
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 100000
                  ? `₹${(v / 100000).toFixed(1)}L`
                  : v >= 1000
                  ? `₹${(v / 1000).toFixed(0)}k`
                  : `₹${v}`
              }
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatINR(value, 0), name]}
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
            <Bar dataKey="Compute" stackId="cost" fill="#4f46e5" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Storage" stackId="cost" fill="#0ea5e9" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Transfer" stackId="cost" fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed cost breakdown table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="text-left py-2.5 px-3 font-semibold">Option</th>
              <th className="text-right py-2.5 px-3 font-semibold">Compute</th>
              <th className="text-right py-2.5 px-3 font-semibold">Storage</th>
              <th className="text-right py-2.5 px-3 font-semibold">Transfer</th>
              <th className="text-right py-2.5 px-3 font-semibold">Total / mo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {costs.list.map((row: CostOptionBreakdown) => {
              const isCheapest = row.key === recommendation.cheapestOptionKey;
              return (
                <tr
                  key={row.key}
                  className={isCheapest ? "bg-emerald-50/60" : "hover:bg-slate-50/80"}
                >
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-slate-900">{row.label}</span>
                      {isCheapest && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100 border border-emerald-200 rounded-full px-2 py-0.5">
                          <Award className="w-3 h-3" />
                          Lowest Cost
                        </span>
                      )}
                      {row.key === "mixedIaaS" && (
                        <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full px-2 py-0.5">
                          Bonus
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{row.details}</p>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatINR(row.compute, 0)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {row.storage === 0 ? "₹0*" : formatINR(row.storage, 0)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {row.transfer === 0 ? "₹0*" : formatINR(row.transfer, 0)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatINR(row.total, 0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-500">
        *SaaS bundles storage and egress into its per-user subscription (₹150/user/mo). On-premise uses local disk and campus LAN; ISP egress is outside the ABES Cloud rate card.
      </p>
    </div>
  );
}
