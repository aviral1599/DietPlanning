import { cn } from "@/lib/utils";
import { Checkbox } from "../ui/checkbox";

/**
 * One item on the grocery list, the Figma "Customer/Checkbox row" (node 2005:1288):
 * 20 px checkbox, name, amount. Ticked items go grey and struck through.
 * Every row but the first has a hairline on top.
 */
export default function GroceryRow({
  name,
  amount,
  checked,
  divider,
  onToggle,
}: {
  name: string;
  amount: string;
  checked: boolean;
  divider: boolean;
  onToggle: () => void;
}) {
  return (
    <li className={cn(divider && "border-t border-secondary")}>
      <label className="flex cursor-pointer items-center gap-3 py-3">
        <Checkbox
          checked={checked}
          onCheckedChange={onToggle}
          className="h-5 w-5 rounded-[5px] border-[var(--customer-control-border)] bg-card shadow-none data-[state=checked]:border-primary [&_svg]:h-3 [&_svg]:w-3 [&_svg]:[stroke-width:3.5]"
        />
        <span className={cn("min-w-0 flex-1 text-[14px] leading-5 tracking-[-0.04em]", checked ? "text-[var(--customer-text-subtle)] line-through" : "text-foreground")}>
          {name}
        </span>
        <span className="shrink-0 text-[12px] leading-4 tracking-[-0.04em] text-[var(--customer-text-subtle)]">{amount}</span>
      </label>
    </li>
  );
}
