"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatINR } from "@/lib/estimator";
import type { ElasticitySimulation } from "@/lib/types";

interface ElasticityChartProps {
  elasticity: ElasticitySimulation;
  scaleUpDelayHours: number;
  targetUtilisation: number;
}

export function ElasticityChart({
  elasticity,
  scaleUpDelayHours,
  targetUtilisation,
}: ElasticityChartProps) {
  const breachPoints = elasticity.hourly.filter((h) => h.isSlaBreach);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          Simulating <span className="font-semibold text-slate-900">{elasticity.vmLabel}</span>{" "}
          ({elasticity.vmCapacityRps} req/s raw ·{" "}
          <span className="font-mono font-medium text-indigo-700">
            {elasticity.usableCapacityPerInstanceRps} req/s
          </span>{" "}
          safe @ {Math.round(targetUtilisation * 100)}% target utilisation ·{" "}
          {scaleUpDelayHours}h scale-up delay)
        </div>
        <div className="text-xs font-mono text-slate-600">
          {elasticity.elasticInstanceHoursPerDay} elastic inst-hrs/day vs{" "}
          {elasticity.fixedInstanceHoursPerDay} fixed inst-hrs/day
        </div>
      </div>

      <div className="h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={elasticity.hourly}
            margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
              interval={1}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              label={{
                value: "Instances",
                angle: -90,
                position: "insideLeft",
                offset: 12,
                style: { fill: "#64748b", fontSize: 11 },
              }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs space-y-1.5 min-w-[200px]">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span className="font-mono font-semibold text-slate-900">
                        {d.label}
                      </span>
                      {d.isSlaBreach ? (
                        <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-full px-1.5 py-0.5">
                          SLA Breach
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-1.5 py-0.5">
                          Healthy
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Traffic load</span>
                      <span className="font-mono font-medium">{d.rps} req/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Needed instances</span>
                      <span className="font-mono font-semibold text-indigo-700">
                        {d.neededInstances}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active (after {scaleUpDelayHours}h delay)</span>
                      <span className={`font-mono font-semibold ${d.isSlaBreach ? "text-rose-600" : "text-emerald-700"}`}>
                        {d.activeInstances}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Fixed peak</span>
                      <span className="font-mono text-slate-700">{d.fixedPeakInstances}</span>
                    </div>
                    {d.isSlaBreach && (
                      <div className="pt-1 border-t border-rose-100 text-rose-700 font-medium">
                        Short by {d.deficitInstances} VM{d.deficitInstances > 1 ? "s" : ""} ({d.deficitRps} req/s over safe capacity)
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
            <Line
              type="stepAfter"
              dataKey="fixedPeakInstances"
              name="Fixed Peak Provisioning"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
            />
            <Area
              type="stepAfter"
              dataKey="neededInstances"
              name="Instances Needed (Target)"
              stroke="#4f46e5"
              strokeWidth={2.5}
              fill="#4f46e5"
              fillOpacity={0.12}
            />
            <Line
              type="stepAfter"
              dataKey="activeInstances"
              name={`Active Serving (${scaleUpDelayHours}h Delay)`}
              stroke="#059669"
              strokeWidth={2}
              dot={false}
            />
            {breachPoints.map((pt) => (
              <ReferenceDot
                key={pt.hour}
                x={pt.label}
                y={pt.activeInstances}
                r={5}
                fill="#e11d48"
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* SLA Breach hours list */}
      {breachPoints.length > 0 ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
            <div className="space-y-2 w-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-rose-900">
                  {breachPoints.length} SLA breach hour{breachPoints.length > 1 ? "s" : ""} detected due to {scaleUpDelayHours}-hour scale-up delay
                </p>
                <span className="text-xs text-rose-700 font-medium">
                  Elasticity saves {formatINR(elasticity.moneySavedByScaling, 0)}/mo ({elasticity.moneySavedByScalingPct}%) vs fixed peak
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {elasticity.slaBreaches.map((b) => (
                  <div
                    key={b.hour}
                    className="bg-white border border-rose-200 rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-semibold text-rose-700">{b.label}</span>
                      <span className="text-slate-500"> · {b.rps} req/s</span>
                    </div>
                    <div className="font-mono text-right text-slate-700">
                      <span className="text-rose-600 font-semibold">{b.activeInstances}</span>/{b.neededInstances} VMs
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center gap-2.5 text-sm text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Zero SLA breach hours for this curve with a {scaleUpDelayHours}-hour scale-up delay.
          </span>
        </div>
      )}
    </div>
  );
}
