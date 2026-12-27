"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, GitCompareArrows, BookOpen, FolderOpen, Code2, Sparkles } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: Sparkles },
  { href: "/scenarios", label: "Saved", icon: FolderOpen },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
  { href: "/api-docs", label: "API", icon: Code2 },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition-colors">
            <Cloud className="w-4 h-4" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-semibold tracking-tight text-slate-900 text-base">
              CloudWise
            </span>
            <span className="hidden sm:inline-block text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full px-2 py-0.5">
              Problem 2
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto py-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
