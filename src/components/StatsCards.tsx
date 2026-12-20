import type { ReactNode } from "react";

export type StatTone = "indigo" | "emerald" | "rose" | "amber" | "sky" | "slate";

export interface Stat {
  label: string;
  value: number | string;
  icon: ReactNode;
  tone: StatTone;
}

const TONES: Record<StatTone, string> = {
  indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  rose: "bg-rose-50 text-rose-600 ring-rose-100",
  amber: "bg-amber-50 text-amber-600 ring-amber-100",
  sky: "bg-sky-50 text-sky-600 ring-sky-100",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};

export default function StatsCards({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ${TONES[stat.tone]}`}
          >
            {stat.icon}
          </span>
          <div className="min-w-0">
            <p className="text-2xl font-bold leading-tight text-slate-900">
              {stat.value}
            </p>
            <p className="truncate text-xs font-medium text-slate-500">
              {stat.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
