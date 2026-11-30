/**
 * One key number on Profile, the Figma "Customer/Profile tile" (node 2008:4939):
 * white card, 16 px padding, 20 px radius; small label, big value with an
 * optional unit on its baseline, optional sub-label. Goes inside a <dl>.
 */
export default function ProfileTile({ label, value, unit, sub }: { label: string; value: string; unit?: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[20px] bg-white p-4">
      <dt className="text-[12px] leading-4 text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-1">
        <span className="text-[24px] font-medium leading-8 tracking-[-0.065em]">{value}</span>
        {/* The space only keeps the copied text readable ("55 kg"); flex drops it from the layout. */}
        {unit && (
          <>
            {" "}
            <span className="text-[14px] leading-5 text-muted-foreground">{unit}</span>
          </>
        )}
      </dd>
      {sub && <dd className="text-[12px] leading-4 text-muted-foreground">{sub}</dd>}
    </div>
  );
}
