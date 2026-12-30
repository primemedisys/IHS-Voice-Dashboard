import { cn } from "./cn.js";

const variants = {
  default: "bg-clinic-50 text-clinic-700 ring-clinic-600/10",
  secondary: "bg-slate-100 text-slate-700 ring-slate-500/10",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  warning: "bg-amber-50 text-amber-700 ring-amber-600/10",
  danger: "bg-red-50 text-red-700 ring-red-600/10",
};
export function Badge({ variant = "default", className, ...props }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", variants[variant], className)} {...props} />;
}
