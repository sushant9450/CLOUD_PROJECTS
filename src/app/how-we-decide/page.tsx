import Link from "next/link";
import { ArrowLeft, BookOpen, Cpu, ShieldCheck, Calculator } from "lucide-react";
import {
  ABES_RATE_CARD,
  DECISION_RULES,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise";

export default function HowWeDecidePage() {
  const serviceRules = DECISION_RULES.filter((r) => r.category === "Service Model");
  const deployRules = DECISION_RULES.filter((r) => r.category === "Deployment Model");

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Advisor
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            How We Decide
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Every recommendation rule, formula, and rate-card value is rendered directly from{" "}
            <code className="font-mono text-xs bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
              src/config/cloudwise.ts
            </code>
            — the exact single source of truth used by the engine.
          </p>
        </div>
      </div>

      {/* System Parameters & Scaling Formula */}
      <div className="cw-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            System Parameters &amp; Elasticity Formula
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Target Utilisation</div>
            <div className="font-mono text-2xl font-bold text-slate-900 mt-1">
              {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1">per running instance</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Minimum Instances</div>
            <div className="font-mono text-2xl font-bold text-slate-900 mt-1">
              {SYSTEM_PARAMETERS.minInstances}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">active at every hour</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Scale-Up Delay</div>
            <div className="font-mono text-2xl font-bold text-slate-900 mt-1">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} hr
            </div>
            <div className="text-[11px] text-slate-500 mt-1">new VMs serve traffic next hour</div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs sm:text-sm overflow-x-auto">
          instances_needed(hour) = max({SYSTEM_PARAMETERS.minInstances}, ceil(req_per_sec ÷ (instance_capacity × {SYSTEM_PARAMETERS.targetUtilisation})))
        </div>
      </div>

      {/* Service Model Rules */}
      <div className="cw-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Service Model Rules (evaluated top to bottom, first match wins)
          </h2>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="text-left py-2.5 px-3 font-semibold w-16">Rule</th>
                <th className="text-left py-2.5 px-3 font-semibold">Condition</th>
                <th className="text-left py-2.5 px-3 font-semibold w-28">Outcome</th>
                <th className="text-left py-2.5 px-3 font-semibold">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {serviceRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-3 font-mono font-semibold text-indigo-700">
                    {rule.id}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-900">
                    {rule.condition}
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {rule.recommendation}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">{rule.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deployment Model Rules */}
      <div className="cw-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Deployment Model Rules (evaluated top to bottom, first match wins)
          </h2>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="text-left py-2.5 px-3 font-semibold w-16">Rule</th>
                <th className="text-left py-2.5 px-3 font-semibold">Condition</th>
                <th className="text-left py-2.5 px-3 font-semibold w-28">Outcome</th>
                <th className="text-left py-2.5 px-3 font-semibold">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deployRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-3 font-mono font-semibold text-emerald-700">
                    {rule.id}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-900">
                    {rule.condition}
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {rule.recommendation}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">{rule.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fictional ABES Cloud Rate Card */}
      <div className="cw-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          ABES Cloud Rate Card (Simulated · No Real Charges)
        </h2>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="text-left py-2.5 px-3 font-semibold">Option</th>
                <th className="text-left py-2.5 px-3 font-semibold">Price</th>
                <th className="text-right py-2.5 px-3 font-semibold">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {Object.values(ABES_RATE_CARD.iaas).map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    {vm.label} ({vm.specs})
                  </td>
                  <td className="py-2.5 px-3 font-mono">₹{vm.hourlyRate} / hour</td>
                  <td className="py-2.5 px-3 text-right font-mono">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-900">
                  Reserved IaaS (any size)
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {Math.round(ABES_RATE_CARD.reserved.discountRate * 100)}% off, all{" "}
                  {ABES_RATE_CARD.reserved.billedHoursPerMonth} hrs/mo
                </td>
                <td className="py-2.5 px-3 text-right font-mono">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-900">
                  {ABES_RATE_CARD.paas.label}
                </td>
                <td className="py-2.5 px-3 font-mono">₹{ABES_RATE_CARD.paas.hourlyRate} / hour</td>
                <td className="py-2.5 px-3 text-right font-mono">
                  {ABES_RATE_CARD.paas.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-900">
                  {ABES_RATE_CARD.saas.label}
                </td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_RATE_CARD.saas.monthlyPerUser} / user / month
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  {ABES_RATE_CARD.saas.capacityLabel}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-900">
                  {ABES_RATE_CARD.onPremise.label}
                </td>
                <td className="py-2.5 px-3 font-mono">
                  ₹2,40,000 over {ABES_RATE_CARD.onPremise.amortizationMonths} mo + ₹
                  {ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep}/mo upkeep
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  {ABES_RATE_CARD.onPremise.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-900">Storage</td>
                <td className="py-2.5 px-3 font-mono">₹{ABES_RATE_CARD.storage.perGbMonth} / GB-month</td>
                <td className="py-2.5 px-3 text-right font-mono">—</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-900">Data transfer out</td>
                <td className="py-2.5 px-3 font-mono">₹{ABES_RATE_CARD.dataTransferOut.perGb} / GB</td>
                <td className="py-2.5 px-3 text-right font-mono">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
