"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search, Star, X } from "lucide-react";
import { DietMark } from "@/components/foodbank/ui";
import { formatPortion } from "@/lib/foodbank/bank";
import { dishFitsProfile, foodRelevance, type ChartPrefs, type ChartProfile, type FoodRelevance } from "@/lib/foodbank/engine";
import { CUISINE_SHORT, type Dish, type DishRole } from "@/lib/foodbank/types";
import { DIET_TYPE_LABELS } from "@/lib/types";

const GROUPS: { key: string; label: string; roles: DishRole[] }[] = [
  { key: "breakfast", label: "Breakfast", roles: ["breakfast"] },
  { key: "mains", label: "Roti, rice & one-pot", roles: ["staple", "one-pot"] },
  { key: "dal", label: "Dal & protein", roles: ["dal", "protein"] },
  { key: "sabzi", label: "Sabzi", roles: ["sabzi"] },
  { key: "sides", label: "Salad, curd & soup", roles: ["salad", "raita", "soup", "side"] },
  { key: "snacks", label: "Snacks", roles: ["snack", "sweet"] },
  { key: "fruit", label: "Fruit & nuts", roles: ["fruit", "nuts"] },
  { key: "drinks", label: "Drinks", roles: ["beverage"] },
];
const PAGE = 12;
const FOCUS_LABEL: Partial<Record<string, string>> = {
  "ir-friendly": "insulin-friendly foods",
  "low-gi": "low GI",
  millet: "millets",
  "high-fibre": "high fibre",
  "high-protein": "high protein",
  "iron-rich": "iron-rich foods",
  "calcium-rich": "calcium-rich foods",
};

type Row = { dish: Dish; rel: FoodRelevance; recommended: boolean; avoided: boolean };
type Show = "all" | "recommended" | "chosen";

export default function FoodSelector({
  dishes,
  profile,
  prefs,
  clientName,
  preferred,
  excluded,
  onChange,
}: {
  dishes: Dish[];
  profile: ChartProfile;
  /** Settings from step 1 (focus, avoid, cuisines, ingredient exclusions). */
  prefs: Partial<ChartPrefs>;
  clientName: string;
  preferred: string[];
  excluded: string[];
  onChange: (preferred: string[], excluded: string[]) => void;
}) {
  const [group, setGroup] = useState(GROUPS[0].key);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const pref = useMemo(() => new Set(preferred), [preferred]);
  const excl = useMemo(() => new Set(excluded), [excluded]);

  // Rank every dish this client can eat (diet, allergies, condition, disliked ingredients).
  const { byGroup, hiddenCount } = useMemo(() => {
    const ok = dishes.filter((d) => !d.hidden && dishFitsProfile(d, profile, { excludeIngredients: prefs.excludeIngredients }));
    const avoid = new Set(prefs.avoidTags ?? []);
    const byGroup: Record<string, Row[]> = {};
    for (const g of GROUPS) {
      const rows = ok
        .filter((d) => g.roles.includes(d.role))
        .map((d) => ({ dish: d, rel: foodRelevance(d, profile, prefs, (c) => DIET_TYPE_LABELS[c]), avoided: d.allTags.some((t) => avoid.has(t)) }))
        .sort((a, b) => b.rel.score - a.rel.score || a.dish.name.localeCompare(b.dish.name));
      // Recommended: the best-scoring quarter of the group with no cautions.
      const clean = rows.filter((r) => !r.rel.cautions.length && !r.avoided && r.rel.score > 0);
      const cut = Math.max(4, Math.ceil(rows.length / 4));
      const top = new Set(clean.slice(0, cut).map((r) => r.dish.id));
      byGroup[g.key] = rows.map((r) => ({ ...r, recommended: top.has(r.dish.id) }));
    }
    return { byGroup, hiddenCount: dishes.filter((d) => !d.hidden).length - ok.length };
  }, [dishes, profile, prefs]);

  const set = (id: string, state: "prefer" | "exclude" | "auto") => {
    const p = new Set(preferred);
    const e = new Set(excluded);
    p.delete(id);
    e.delete(id);
    if (state === "prefer") p.add(id);
    if (state === "exclude") e.add(id);
    onChange([...p], [...e]);
  };
  const bulk = (ids: string[], state: "prefer" | "exclude" | "auto") => {
    const p = new Set(preferred);
    const e = new Set(excluded);
    for (const id of ids) {
      p.delete(id);
      e.delete(id);
      if (state === "prefer") p.add(id);
      if (state === "exclude") e.add(id);
    }
    onChange([...p], [...e]);
  };

  const q = search.trim().toLowerCase();
  const rowsAll = byGroup[group] ?? [];
  const rows = rowsAll.filter((r) => {
    if (q && !r.dish.name.toLowerCase().includes(q) && !(r.dish.local ?? "").toLowerCase().includes(q)) return false;
    if (show === "recommended") return r.recommended;
    if (show === "chosen") return pref.has(r.dish.id) || excl.has(r.dish.id);
    return true;
  });
  const limit = expanded[group] || q || show !== "all" ? rows.length : PAGE;
  const left = rowsAll.filter((r) => !excl.has(r.dish.id) && (!r.avoided || pref.has(r.dish.id))).length;
  const conditions = [profile.dietType, ...(profile.conditions ?? [])].filter((c, i, a) => a.indexOf(c) === i);

  const groupLabel = GROUPS.find((g) => g.key === group)?.label.toLowerCase();

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-np-fill p-5 text-sm">
        <div className="text-base font-medium text-np-fg">Suggested foods for {clientName}</div>
        <p className="mt-1.5 text-np-muted">
          Ranked for {conditions.map((c) => DIET_TYPE_LABELS[c]).join(" + ")}
          {prefs.focusTags?.length ? `, with a focus on ${prefs.focusTags.map((t) => FOCUS_LABEL[t] ?? t.replace(/-/g, " ")).join(", ")}` : ""}. Mark the foods the client likes with{" "}
          <b className="font-medium text-np-fg">Include</b> so the planner uses them often, and anything they won&apos;t eat with{" "}
          <b className="font-medium text-np-fg">Exclude</b>. Leave the rest to the planner.
        </p>
        <div className="mt-2 text-xs text-np-muted">
          <b className="font-medium text-np-fg">{preferred.length}</b> included · <b className="font-medium text-np-fg">{excluded.length}</b> excluded
          {hiddenCount > 0 && <> · {hiddenCount} foods hidden because of diet, allergies, condition or disliked ingredients</>}
        </div>
      </div>

      <div className="flex flex-col gap-6 md:flex-row">
        {/* groups */}
        <nav aria-label="Food groups" className="flex gap-1 overflow-x-auto md:w-[210px] md:shrink-0 md:flex-col md:overflow-visible">
          {GROUPS.map((g) => {
            const list = byGroup[g.key] ?? [];
            const inc = list.filter((r) => pref.has(r.dish.id)).length;
            const exc = list.filter((r) => excl.has(r.dish.id)).length;
            const active = g.key === group;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => setGroup(g.key)}
                aria-current={active}
                className={`flex h-10 shrink-0 items-center justify-between gap-3 rounded-xl px-3 text-left text-sm transition ${
                  active ? "bg-np-primary text-white" : "text-np-fg hover:bg-np-fill"
                }`}
              >
                <span className="whitespace-nowrap font-medium">{g.label}</span>
                <span className={`flex items-center gap-1.5 whitespace-nowrap text-xs tabular-nums ${active ? "text-white/60" : "text-np-subtle"}`}>
                  {inc > 0 && (
                    <span className={`flex items-center gap-0.5 ${active ? "text-white" : "text-np-fg"}`}>
                      <Star size={11} strokeWidth={1.67} aria-hidden="true" />
                      {inc}
                      <span className="sr-only"> included</span>
                    </span>
                  )}
                  {exc > 0 && (
                    <span className={`flex items-center gap-0.5 ${active ? "text-red-300" : "text-red-600"}`}>
                      <X size={11} strokeWidth={1.67} aria-hidden="true" />
                      {exc}
                      <span className="sr-only"> excluded</span>
                    </span>
                  )}
                  {list.length}
                </span>
              </button>
            );
          })}
        </nav>

        {/* dishes */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-[260px]">
              <Search size={16} strokeWidth={1.67} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-np-muted" aria-hidden="true" />
              <input className="input pl-9" placeholder="Search this group" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search foods" />
            </div>
            <div role="group" aria-label="Show" className="inline-flex rounded-full bg-np-fill p-1">
              {(
                [
                  ["all", "All, best first"],
                  ["recommended", "Recommended"],
                  ["chosen", "My choices"],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={show === v}
                  onClick={() => setShow(v)}
                  className={`h-8 rounded-full px-3 text-xs font-medium transition ${show === v ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"}`}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="ml-auto flex flex-wrap gap-2">
              <button className="btn-secondary h-8 px-3 text-xs" onClick={() => bulk(rowsAll.filter((r) => r.recommended).map((r) => r.dish.id), "prefer")}>
                <Star size={14} strokeWidth={1.67} aria-hidden="true" />
                Include recommended
              </button>
              <button
                className="btn-secondary h-8 px-3 text-xs"
                onClick={() => bulk(rowsAll.filter((r) => r.rel.cautions.length && !pref.has(r.dish.id)).map((r) => r.dish.id), "exclude")}
              >
                <X size={14} strokeWidth={1.67} aria-hidden="true" />
                Exclude flagged
              </button>
              <button className="btn-secondary h-8 px-3 text-xs" onClick={() => bulk(rowsAll.map((r) => r.dish.id), "auto")}>
                Clear group
              </button>
            </div>
          </div>

          {left < 4 && (
            <div className="rounded-xl bg-np-pending-bg px-3 py-2 text-xs text-np-pending-fg">
              Only {left} {groupLabel} option{left === 1 ? "" : "s"} left for the planner. Expect repeats, or include a few more.
            </div>
          )}

          <ul className="grid gap-3 lg:grid-cols-2">
            {rows.slice(0, limit).map(({ dish: d, rel, recommended, avoided }) => {
              const state = pref.has(d.id) ? "prefer" : excl.has(d.id) ? "exclude" : "auto";
              return (
                <li
                  key={d.id}
                  className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                    state === "prefer" ? "border-np-primary bg-white" : state === "exclude" ? "border-transparent bg-red-100" : "border-np-line bg-white"
                  }`}
                >
                  <span className="mt-1">
                    <DietMark dish={d} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`text-sm font-medium ${state === "exclude" ? "text-np-muted line-through" : "text-np-fg"}`}>{d.name}</span>
                      {recommended && state !== "exclude" && (
                        <span className="rounded-full bg-np-lime px-2 py-0.5 text-xs text-np-lime-fg">Recommended</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-np-muted">
                      {Math.round(d.perUnit.kcal * d.unit.default)} kcal · {formatPortion(d, d.unit.default)} · {CUISINE_SHORT[d.cuisine]}
                    </div>
                    {(rel.reasons.length > 0 || rel.cautions.length > 0 || avoided) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {rel.reasons.map((r) => (
                          <span key={r} className="rounded-full bg-np-lime px-2.5 py-0.5 text-xs text-np-lime-fg">
                            {r}
                          </span>
                        ))}
                        {rel.cautions.map((c) => (
                          <span key={c} className="rounded-full bg-np-pending-bg px-2.5 py-0.5 text-xs text-np-pending-fg">
                            {c}
                          </span>
                        ))}
                        {avoided && state !== "prefer" && (
                          <span className="rounded-full bg-np-fill px-2.5 py-0.5 text-xs text-np-muted">Skipped by Avoid settings</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      aria-pressed={state === "prefer"}
                      onClick={() => set(d.id, state === "prefer" ? "auto" : "prefer")}
                      title="Include — the planner uses it often"
                      className={`grid h-7 w-7 place-items-center rounded-full border transition ${
                        state === "prefer" ? "border-np-primary bg-np-primary text-white" : "border-np-line bg-white text-np-muted hover:border-np-muted hover:text-np-fg"
                      }`}
                    >
                      <Star size={14} strokeWidth={1.67} aria-hidden="true" />
                      <span className="sr-only">Include {d.name}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={state === "exclude"}
                      onClick={() => set(d.id, state === "exclude" ? "auto" : "exclude")}
                      title="Exclude — never used in this chart"
                      className={`grid h-7 w-7 place-items-center rounded-full border transition ${
                        state === "exclude" ? "border-red-600 bg-red-600 text-white" : "border-np-line bg-white text-np-muted hover:border-red-300 hover:text-red-600"
                      }`}
                    >
                      <X size={14} strokeWidth={1.67} aria-hidden="true" />
                      <span className="sr-only">Exclude {d.name}</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.length === 0 && <div className="rounded-2xl border border-dashed border-np-line p-6 text-center text-sm text-np-muted">No foods match.</div>}
          {rows.length > limit && (
            <button
              type="button"
              className="mx-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-np-muted hover:bg-np-fill hover:text-np-fg"
              onClick={() => setExpanded({ ...expanded, [group]: true })}
            >
              <ChevronDown size={14} strokeWidth={1.67} aria-hidden="true" />
              Show all {rows.length} {groupLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
