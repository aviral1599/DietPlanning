import { Salad } from "lucide-react";

/** Lime round brand mark with the salad icon (top bar and sign-in panel). */
export default function BrandMark({ size = 32 }: { size?: 32 | 40 }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-np-lime text-np-fg ${size === 40 ? "size-10" : "size-8"}`}
    >
      <Salad className={size === 40 ? "size-5" : "size-[18px]"} strokeWidth={1.67} />
    </span>
  );
}
