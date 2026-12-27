"use client";

import { useMemo, useState } from "react";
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
import { GitCompareArrows, ArrowRightLeft } from "lucide-react";
import { WORKLOAD_TEMPLATES } from "@/config/cloudwise";
import { estimateWorkload, formatINR } from "@/lib/estimator";
import type { EstimateResult, SavedScenario } from "@/lib/types";

interface ComparableItem {
  id: string;
  label: string;
  source: "saved" | "template";
  estimate: EstimateResult;
}

interface CompareClientProps {
  savedScenarios: SavedScenario[];
  initialA?: string;
  initialB?: string;
}

export function CompareClient({
  savedScenarios,
  initialA,
  initialB,
}: CompareClientProps) {
  const items = useMemo<ComparableItem[]>(() => {
    const saved: ComparableItem[] = savedScenarios.map((s) => ({
      id: s.id,
      label: `[Saved] ${s.name}`,
      source: "saved",
      estimate: s.estimate,
    }));
    const templates: ComparableItem[] = WORKLOAD_TEMPLATES.map((tpl) => ({
      id: `tpl:${tpl.id}`,
      label: `[Template] ${tpl.name}`,
      source: "template",
      estimate: estimateWorkload({
        name: tpl.name,
        description: tpl.tagline,
        users: tpl.users,
        storageGB: tpl.storageGB,
        dataOutGB: tpl.dataOutGB,
        osControlNeeded: tpl.osControlNeeded,
        dataOnCampus: tpl.dataOnCampus,
        iaasSize: tpl.iaasSize,
        trafficCurve: tpl.trafficCurve,
      }),
    }));
    return [...saved, ...templates];
  }, [savedScenarios]);

  const defaultA =
    items.find((i) => i.id === initialA)?.id || items[0]?.id || "";
  const defaultB =
    items.find((i) => i.id === initialB && i.id !== defaultA)?.id ||
    items.find((i) => i.id !== defaultA)?.id ||
    items[0]?.id ||
    "";

  const [idA, setIdA] = useState(defaultA);
  const [idB, setIdB] = useState(defaultB);

  const itemA = items.find((i) => i.id === idA) || items[0];
  const itemB = items.find((i) => i.id === idB) || items[1] || items[0];

  const chartData = itemA.estimate.costs.list.map((rowA, idx) => {
    const rowB = itemB.estimate.costs.list[idx];
    return {
      option: rowA.shortLabel,
      [itemA.estimate.input.name]: rowA.total,
      [itemB.estimate.input.name]: rowB.total,
    };
  });

  const nameA = itemA.estimate.input.name;
  const nameB =
    itemB.estimate.input.name === nameA
      ? `${itemB.estimate.input.name} (B)`
      : itemB.estimate.input.name;

  const fixedChartData = itemA.estimate.costs.list.map((rowA, idx) => ({
    option: rowA.shortLabel,
    A: rowA.total,
    B: itemB.estimate.costs.list[idx].total,
  }));

  function swap() {
    setIdA(idB);
    setIdB(idA);
  }

  return (
    <div className="space-y-6">
      {/* Selector bar */}
      <div className="cw-card p-5">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
          <label className="block">
            <span className="block text-xs font-semibold text-indigo-700 mb-1">
              Scenario A
            </span>
            <select
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={swap}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
            title="Swap scenarios"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Swap
          </button>

          <label className="block">
            <span className="block text-xs font-semibold text-emerald-700 mb-1">
              Scenario B
            </span>
            <select
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {savedScenarios.length < 2 && (
          <p className="text-[11px] text-slate-500 mt-3">
            Tip: Save scenarios from the Advisor page (with <code className="font-mono">DATABASE_URL</code> configured) to compare persisted database records here. Built-in templates are available for instant demoing.
          </p>
        )}
      </div>

      {/* Grouped cost chart */}
      <div className="cw-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="w-4 h-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Cost Comparison ({chartData.length} options)
          </h2>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={fixedChartData}
              margin={{ top: 10, right: 12, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="option"
                tick={{ fill: "#475569", fontSize: 11 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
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
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="A" name={`A: ${nameA}`} fill="#4f46e5" radius={[6, 6, 0, 0]} />
              <Bar dataKey="B" name={`B: ${nameB}`} fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Side-by-side metrics table */}
      <div className="cw-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="text-left py-3 px-4 font-semibold">Metric</th>
                <th className="text-left py-3 px-4 font-semibold text-indigo-700">
                  A: {nameA}
                </th>
                <th className="text-left py-3 px-4 font-semibold text-emerald-700">
                  B: {nameB}
                </th>
                <th className="text-right py-3 px-4 font-semibold">Diff (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <MetricRow
                label="Recommended Service Model"
                a={itemA.estimate.recommendation.serviceModel}
                b={itemB.estimate.recommendation.serviceModel}
              />
              <MetricRow
                label="Recommended Deployment"
                a={itemA.estimate.recommendation.deploymentModel}
                b={itemB.estimate.recommendation.deploymentModel}
              />
              <MetricRow
                label="Users"
                a={`${itemA.estimate.input.users}`}
                b={`${itemB.estimate.input.users}`}
                diff={`${itemB.estimate.input.users - itemA.estimate.input.users >= 0 ? "+" : ""}${
                  itemB.estimate.input.users - itemA.estimate.input.users
                }`}
              />
              <MetricRow
                label="Peak Traffic"
                a={`${itemA.estimate.elasticity.peakRps} req/s`}
                b={`${itemB.estimate.elasticity.peakRps} req/s`}
                diff={`${(
                  itemB.estimate.elasticity.peakRps -
                  itemA.estimate.elasticity.peakRps
                ).toFixed(0)} req/s`}
              />
              <MetricRow
                label="Storage / Transfer Out"
                a={`${itemA.estimate.input.storageGB} GB / ${itemA.estimate.input.dataOutGB} GB`}
                b={`${itemB.estimate.input.storageGB} GB / ${itemB.estimate.input.dataOutGB} GB`}
              />
              <MetricRow
                label="OS Control / Data on Campus"
                a={`${itemA.estimate.input.osControlNeeded ? "Yes" : "No"} / ${
                  itemA.estimate.input.dataOnCampus ? "Yes" : "No"
                }`}
                b={`${itemB.estimate.input.osControlNeeded ? "Yes" : "No"} / ${
                  itemB.estimate.input.dataOnCampus ? "Yes" : "No"
                }`}
              />
              <CostDiffRow
                label="Cheapest Monthly Option"
                a={itemA.estimate.recommendation.cheapestMonthlyTotal}
                b={itemB.estimate.recommendation.cheapestMonthlyTotal}
              />
              <CostDiffRow
                label="On-Demand IaaS / mo"
                a={itemA.estimate.costs.onDemandIaaS.total}
                b={itemB.estimate.costs.onDemandIaaS.total}
              />
              <CostDiffRow
                label="Reserved IaaS / mo"
                a={itemA.estimate.costs.reservedIaaS.total}
                b={itemB.estimate.costs.reservedIaaS.total}
              />
              <CostDiffRow
                label="Mixed Plan (Bonus) / mo"
                a={itemA.estimate.costs.mixedIaaS.total}
                b={itemB.estimate.costs.mixedIaaS.total}
              />
              <CostDiffRow
                label="PaaS / mo"
                a={itemA.estimate.costs.paas.total}
                b={itemB.estimate.costs.paas.total}
              />
              <CostDiffRow
                label="SaaS / mo"
                a={itemA.estimate.costs.saas.total}
                b={itemB.estimate.costs.saas.total}
              />
              <CostDiffRow
                label="On-Premise / mo (amortized)"
                a={itemA.estimate.costs.onPremise.total}
                b={itemB.estimate.costs.onPremise.total}
              />
              <MetricRow
                label="Over-Provisioning Waste"
                a={`${itemA.estimate.elasticity.overProvisioningWastePct.toFixed(1)}%`}
                b={`${itemB.estimate.elasticity.overProvisioningWastePct.toFixed(1)}%`}
                diff={`${(
                  itemB.estimate.elasticity.overProvisioningWastePct -
                  itemA.estimate.elasticity.overProvisioningWastePct
                ).toFixed(1)}%`}
              />
              <MetricRow
                label="SLA Breach Hours (1h delay)"
                a={`${itemA.estimate.elasticity.slaBreachHoursCount} hrs`}
                b={`${itemB.estimate.elasticity.slaBreachHoursCount} hrs`}
                diff={`${
                  itemB.estimate.elasticity.slaBreachHoursCount -
                  itemA.estimate.elasticity.slaBreachHoursCount
                } hrs`}
              />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetricRow({
  label,
  a,
  b,
  diff = "—",
}: {
  label: string;
  a: string;
  b: string;
  diff?: string;
}) {
  return (
    <tr className="hover:bg-slate-50/70">
      <td className="py-2.5 px-4 font-medium text-slate-700">{label}</td>
      <td className="py-2.5 px-4 font-mono text-slate-900">{a}</td>
      <td className="py-2.5 px-4 font-mono text-slate-900">{b}</td>
      <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500">{diff}</td>
    </tr>
  );
}

function CostDiffRow({ label, a, b }: { label: string; a: number; b: number }) {
  const diff = b - a;
  return (
    <tr className="hover:bg-slate-50/70">
      <td className="py-2.5 px-4 font-medium text-slate-700">{label}</td>
      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
        {formatINR(a, 0)}
      </td>
      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
        {formatINR(b, 0)}
      </td>
      <td
        className={`py-2.5 px-4 text-right font-mono tabular-nums text-xs font-semibold ${
          diff < 0
            ? "text-emerald-700"
            : diff > 0
            ? "text-rose-600"
            : "text-slate-500"
        }`}
      >
        {diff === 0 ? "₹0" : `${diff > 0 ? "+" : "−"}${formatINR(Math.abs(diff), 0)}`}
      </td>
    </tr>
  );
}
