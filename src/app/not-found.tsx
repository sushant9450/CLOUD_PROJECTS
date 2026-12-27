import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="cw-card p-12 max-w-lg mx-auto text-center space-y-3 my-10">
      <p className="font-mono text-xs font-semibold text-indigo-600 uppercase tracking-wider">
        404 Not Found
      </p>
      <h1 className="text-xl font-bold text-slate-900">
        Scenario or page not found
      </h1>
      <p className="text-sm text-slate-600">
        The link may have been deleted or typed incorrectly.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-4 py-2 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to CloudWise Advisor
      </Link>
    </div>
  );
}
