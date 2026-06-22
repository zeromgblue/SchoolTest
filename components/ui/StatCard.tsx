import { type ComponentType, type ReactNode } from "react";
import { Card } from "./Card";

type IconType = ComponentType<{ className?: string }>;
type Tone = "violet" | "emerald" | "sky" | "amber" | "rose" | "slate";

const toneClass: Record<Tone, string> = {
  violet: "bg-violet-50 text-violet-600",
  emerald: "bg-emerald-50 text-emerald-600",
  sky: "bg-sky-50 text-sky-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-600",
};

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "violet",
}: {
  icon?: IconType;
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-4">
        {Icon && (
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${toneClass[tone]}`}
          >
            <Icon className="h-6 w-6" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm text-slate-500">{label}</p>
          <p className="font-display text-3xl font-bold leading-tight text-slate-900">
            {value}
          </p>
          {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
        </div>
      </div>
    </Card>
  );
}
