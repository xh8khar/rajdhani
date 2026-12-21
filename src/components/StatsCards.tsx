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
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-7">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md sm:p-4"
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 sm:h-10 sm:w-10 ${TONES[stat.tone]}`}
          >
            {stat.icon}
          </span>
          <div className="min-w-0">
            <p className="break-words text-lg font-bold leading-tight tracking-tight text-slate-900 sm:text-xl xl:text-2xl">
              {stat.value}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
              {stat.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
