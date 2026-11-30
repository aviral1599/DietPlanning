"use client";

import { LogOut, User } from "lucide-react";
import { conditionsLabel, subjectConditions } from "@/lib/conditions";
import type { PortalData } from "@/lib/foodbank/portal";
import { interpretLabs } from "@/lib/glycemic";
import LabPill from "../profile/LabPill";
import ProfileTile from "../profile/ProfileTile";
import ScreenHeader from "../shell/ScreenHeader";
import SectionCard from "../shell/SectionCard";
import { Button } from "../ui/button";
import { Tag } from "../ui/tag";

/** Profile: the assessment (labs, key numbers), goals, do's and don'ts, food lists, and Sign out. */
export default function ProfileTab({ data, onSignOut }: { data: PortalData; onSignOut: () => void }) {
  return (
    <div className="tracking-[-0.04em]">
      {data.subject && data.results ? (
        <Assessment data={data} />
      ) : (
        <>
          <ScreenHeader title={data.client.name} />
          <div className="mt-4 px-4 pt-1">
            {/* Same look as the Figma "Customer/Empty state" (title and button hidden). */}
            <div className="flex flex-col items-center gap-3 rounded-[20px] bg-white p-8 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-[var(--customer-lime-bg)] text-[var(--customer-lime-fg)]">
                <User className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className="text-[14px] leading-5 text-muted-foreground">Your assessment will appear here once your nutritionist completes it.</p>
            </div>
          </div>
        </>
      )}
      <div className="mt-4 px-4 pt-2">
        <Button variant="outline" size="lg" className="w-full" onClick={onSignOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </div>
  );
}

function Assessment({ data }: { data: PortalData }) {
  const s = data.subject!;
  const r = data.results!;
  const a = data.analysis;
  const labs = interpretLabs(s.labs ?? {}).findings;
  const lists = [
    { heading: "Your goals", items: a?.dietaryGoals },
    { heading: "Do’s ✓", items: a?.dos },
    { heading: "Don’ts ✗", items: a?.donts },
  ].filter((l) => l.items && l.items.length > 0);
  const foods = [
    { heading: "Foods to include", items: a?.foodsToInclude, tone: "lime" as const },
    { heading: "Foods to limit / avoid", items: a?.foodsToExclude, tone: "amber" as const },
  ].filter((l) => l.items && l.items.length > 0);

  return (
    <>
      <ScreenHeader
        title={s.clientName}
        subtitle={
          <>
            {s.age} years · {s.sex} · {s.heightCm} cm · {s.weightKg} kg · {conditionsLabel(subjectConditions(s), s.glycemicStatus)} ·{" "}
            <span className="capitalize">{s.dietPreference}</span>
          </>
        }
      />

      <div className="mt-4 flex flex-col gap-3 px-4">
        {labs.length > 0 && (
          <ul aria-label="Lab results" className="flex flex-wrap gap-2">
            {labs.map((f) => (
              <li key={f.key} className="flex">
                <LabPill value={`${f.label} ${f.value}`} range={f.band} tone={f.tone} />
              </li>
            ))}
          </ul>
        )}
        <dl className="grid grid-cols-2 gap-2">
          <ProfileTile label="BMI" value={r.bmi.toFixed(1)} sub={r.bmiCategory} />
          <ProfileTile label="Ideal weight" value={String(r.ibw)} unit="kg" sub={r.weightStatusLabel} />
          <ProfileTile label="Daily energy" value={String(Math.round(r.energy))} unit="kcal" />
          <ProfileTile label="Daily protein" value={String(Math.round(r.protein.grams))} unit="g" />
        </dl>
        {data.reportDate && (
          <p className="text-[12px] leading-4 text-[var(--customer-text-subtle)]">
            Assessment updated {new Date(data.reportDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
          </p>
        )}
      </div>

      {lists.length + foods.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 px-4 pt-1">
          {lists.map((l) => (
            <SectionCard key={l.heading} heading={l.heading}>
              <ul className="flex flex-col gap-1.5">
                {l.items!.map((x, i) => (
                  // Bullet drawn like the Figma list (6 px dot, text indented 21 px).
                  <li key={i} className="relative pl-[21px] before:absolute before:left-[7.5px] before:top-2 before:size-1.5 before:rounded-full before:bg-current">
                    {x}
                  </li>
                ))}
              </ul>
            </SectionCard>
          ))}
          {foods.map((l) => (
            <SectionCard key={l.heading} heading={l.heading}>
              <ul className="flex flex-wrap gap-1.5 pt-1">
                {l.items!.map((x, i) => (
                  <li key={i} className="flex">
                    <Tag tone={l.tone}>{x}</Tag>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ))}
        </div>
      )}
    </>
  );
}
