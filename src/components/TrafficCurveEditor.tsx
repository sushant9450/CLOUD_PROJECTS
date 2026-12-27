"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";

interface TrafficCurveEditorProps {
  values: number[];
  onChange: (next: number[]) => void;
}

export function TrafficCurveEditor({ values, onChange }: TrafficCurveEditorProps) {
  const [showGrid, setShowGrid] = useState(false);
  const maxVal = Math.max(20, ...values);

  function updateHour(hour: number, raw: string) {
    const parsed = raw === "" ? 0 : Math.max(0, Math.min(100000, Number(raw) || 0));
    const next = [...values];
    next[hour] = parsed;
    onChange(next);
  }

  function scaleCurve(factor: number) {
    onChange(values.map((v) => Math.max(0, Math.round(v * factor))));
  }

  function flattenCurve() {
    const avg = Math.round(values.reduce((a, b) => a + b, 0) / 24);
    onChange(Array(24).fill(avg));
  }

  const peak = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / 24;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-600">
          Peak: <span className="font-mono font-semibold text-slate-900">{peak} req/s</span>
          {" · "}
          Avg: <span className="font-mono font-semibold text-slate-900">{avg.toFixed(0)} req/s</span>
          {" · "}
          Ratio:{" "}
          <span className="font-mono font-semibold text-indigo-700">
            {avg > 0 ? (peak / avg).toFixed(2) : "1.00"}×
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scaleCurve(0.5)}
            className="text-[11px] font-medium px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            0.5×
          </button>
          <button
            type="button"
            onClick={() => scaleCurve(1.5)}
            className="text-[11px] font-medium px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            1.5×
          </button>
          <button
            type="button"
            onClick={flattenCurve}
            className="text-[11px] font-medium px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            Flatten
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3" />
            {showGrid ? "Hide inputs" : "Edit 24 hrs"}
          </button>
        </div>
      </div>

      {/* Interactive visual bar preview */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="h-24 flex items-end gap-[3px]" aria-label="24-hour traffic curve preview">
          {values.map((val, hour) => {
            const pct = Math.max(4, (val / maxVal) * 100);
            const isPeak = val === peak && peak > 0;
            return (
              <div
                key={hour}
                className="flex-1 h-full flex flex-col justify-end items-center group relative"
                title={`${String(hour).padStart(2, "0")}:00 — ${val} req/s`}
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    isPeak
                      ? "bg-indigo-600"
                      : "bg-indigo-400/80 group-hover:bg-indigo-500"
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1.5 px-0.5">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>23:00</span>
        </div>
      </div>

      {showGrid && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
          {values.map((val, hour) => (
            <label key={hour} className="block">
              <span className="block text-[10px] font-mono text-slate-500 mb-0.5">
                {String(hour).padStart(2, "0")}:00
              </span>
              <input
                type="number"
                min={0}
                max={100000}
                value={val}
                onChange={(e) => updateHour(hour, e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
