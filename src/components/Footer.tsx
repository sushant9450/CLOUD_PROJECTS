import Link from "next/link";
import { STUDENT_INFO } from "@/config/cloudwise";

export function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-white mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div>
          <span className="font-medium text-slate-700">{STUDENT_INFO.projectName}</span>
          {" · "}
          Cloud Hackathon 2026 · {STUDENT_INFO.college} · {STUDENT_INFO.course}
        </div>
        <div className="flex items-center gap-4">
          <span>Simulated ABES Cloud rate card (no real charges)</span>
          <Link href="/health" className="font-mono text-slate-600 hover:text-indigo-600 underline underline-offset-2">
            GET /health
          </Link>
        </div>
      </div>
    </footer>
  );
}
