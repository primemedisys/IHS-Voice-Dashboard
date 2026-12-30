import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "./cn.js";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({ className, children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out" />
      <DialogPrimitive.Content className={cn("fixed inset-y-0 left-0 z-50 flex w-[min(88vw,320px)] flex-col bg-white p-4 shadow-2xl outline-none sm:inset-y-3 sm:left-3 sm:rounded-2xl", className)} {...props}>
        {children}
        <DialogPrimitive.Close aria-label="Close navigation" className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <X size={18} />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
