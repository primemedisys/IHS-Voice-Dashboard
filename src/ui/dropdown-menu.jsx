import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { cn } from "./cn.js";

export const DropdownMenu = Dropdown.Root;
export const DropdownMenuTrigger = Dropdown.Trigger;
export const DropdownMenuGroup = Dropdown.Group;
export const DropdownMenuSeparator = ({ className, ...props }) => (
  <Dropdown.Separator className={cn("my-1 h-px bg-slate-100", className)} {...props} />
);
export const DropdownMenuItem = ({ className, ...props }) => (
  <Dropdown.Item className={cn("flex cursor-pointer select-none items-center rounded-lg px-3 py-2 text-sm text-slate-700 outline-none focus:bg-clinic-50 focus:text-clinic-700 data-[disabled]:pointer-events-none data-[disabled]:opacity-40", className)} {...props} />
);
export const DropdownMenuContent = ({ className, sideOffset = 6, ...props }) => (
  <Dropdown.Portal>
    <Dropdown.Content sideOffset={sideOffset} className={cn("z-50 min-w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl outline-none", className)} {...props} />
  </Dropdown.Portal>
);
