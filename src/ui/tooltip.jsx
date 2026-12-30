import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "./cn.js";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;
export function TooltipContent({ className, sideOffset = 6, ...props }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content sideOffset={sideOffset} className={cn("z-50 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-lg", className)} {...props} />
    </TooltipPrimitive.Portal>
  );
}
