import { Loader2 } from "lucide-react";

export function Loader({
  fullScreen = false,
  label,
}: {
  fullScreen?: boolean;
  label?: string;
}) {
  const inner = (
    <div className="flex animate-fade-in flex-col items-center gap-3 text-violet-500">
      <Loader2 className="h-7 w-7 animate-spin" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
  if (fullScreen) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-50">
        {inner}
      </div>
    );
  }
  return (
    <div className="flex w-full items-center justify-center py-12">{inner}</div>
  );
}
