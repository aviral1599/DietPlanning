"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { INGREDIENT_MAP } from "@/lib/foodbank/bank";
import { INGREDIENT_TO_NVIF, NVIF_FOODS } from "@/lib/nvif/data";
import { NVIF_EXCHANGE_LISTS } from "@/lib/nvif/reference";

// Which food-bank ingredients each book food is linked to.
const LINKED = new Map<number, { name: string; approx?: boolean }[]>();
for (const [key, link] of Object.entries(INGREDIENT_TO_NVIF)) {
  const ing = INGREDIENT_MAP[key];
  if (!ing) continue;
  const list = LINKED.get(link.sl) ?? [];
  list.push({ name: ing.name, approx: link.approx });
  LINKED.set(link.sl, list);
}

const fmt = (v: number | undefined, d = 1) => (v == null ? "—" : d === 0 ? String(Math.round(v)) : v.toFixed(d));

/** Read-only reference: "Nutritive Value of Indian Foods" (NIN 1989), common foods. */
export default function NvifTable() {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [linkedOnly, setLinkedOnly] = useState(false);
  const groups = useMemo(() => Array.from(new Set(NVIF_FOODS.map((f) => f.group))), []);
  const rows = NVIF_FOODS.filter(
    (f) =>
      (!group || f.group === group) &&
      (!linkedOnly || LINKED.has(f.sl)) &&
      (!q || `${f.name} ${(LINKED.get(f.sl) ?? []).map((l) => l.name).join(" ")}`.toLowerCase().includes(q.toLowerCase()))
  );

  const TH = "h-10 px-3 text-left text-xs font-medium text-np-muted whitespace-nowrap";
  const TD = "px-3 py-3 tabular-nums text-np-fg";

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-col gap-2 p-6 text-sm leading-relaxed text-np-muted">
        <p className="text-base font-medium text-np-fg">
          Nutritive Value of Indian Foods — NIN-ICMR, 1989 edition
        </p>
        <p className="text-xs">Gopalan, Rama Sastri, Balasubramanian; revised by Narasinga Rao, Deosthale, Pant</p>
        <p>
          Reference only. Food bank nutrition is calculated from IFCT 2017, NIN&rsquo;s newer tables. When comparing,
          note that this book&rsquo;s <b className="font-medium text-np-fg">carbs are by difference</b> (they include most dietary fibre), its{" "}
          <b className="font-medium text-np-fg">fibre is crude fibre</b> (far lower than dietary fibre), and energy uses 4/4/9 kcal per gram. A dash means the book
          gives no value, not zero.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-[320px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-np-fg" strokeWidth={1.67} />
          <input className="input h-10 bg-white pl-10" placeholder="Search food" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input h-10 w-auto min-w-[200px] bg-white" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Food group">
          <option value="">All groups</option>
          {groups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-np-fg">
          <input type="checkbox" className="size-4 accent-np-primary" checked={linkedOnly} onChange={(e) => setLinkedOnly(e.target.checked)} />
          Only foods used in the food bank
        </label>
        <span className="ml-auto text-xs text-np-muted">{rows.length} of {NVIF_FOODS.length} foods · per 100 g edible portion</span>
      </div>

      <div className="card overflow-hidden px-3 py-2">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[1150px] text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-np-line">
                {["#", "Food (book)", "kcal", "Protein", "Fat", "Carbs*", "Crude fibre", "Ca mg", "Fe mg", "Na mg", "K mg", "Vit C mg", "Folate µg", "Food bank ingredient"].map((h, i) => (
                  <th key={h} className={`${TH} ${i > 1 && i < 13 ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.sl} className="border-b border-np-line last:border-0">
                  <td className="px-3 py-3 tabular-nums text-np-muted">{f.sl}</td>
                  <td className="px-3 py-3">
                    <div className="text-np-fg">{f.name}</div>
                    <div className="text-xs text-np-muted">{f.group}</div>
                  </td>
                  <td className={`${TD} text-right`}>{fmt(f.kcal, 0)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.protein)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.fat)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.carbs)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.fibre)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.calcium, 0)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.iron)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.sodium, 0)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.potassium, 0)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.vitc, 0)}</td>
                  <td className={`${TD} text-right`}>{fmt(f.folate_total, 0)}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(LINKED.get(f.sl) ?? []).map((l) => (
                        <span key={l.name} className="whitespace-nowrap rounded-full bg-np-fill px-2.5 py-1 text-xs text-np-fg">
                          {l.name}{l.approx ? " (≈)" : ""}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="py-10 text-center text-sm text-np-muted">No foods match.</div>}
        </div>
      </div>
      <p className="px-1 text-xs text-np-muted">* Carbohydrate by difference. (≈) = related form or variety, not an identical food.</p>

      <div className="card overflow-hidden px-3 py-2">
        <div className="px-3 pb-2 pt-3">
          <div className="text-base font-medium text-np-fg">The book&rsquo;s food exchange system (Table 2, 1 cup = 200 ml)</div>
          <div className="mt-0.5 text-xs text-np-muted">For reference — plans use the clinic&rsquo;s 11-group exchange list.</div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-np-line">
              {["Exchange list", "Serving", "Carbs g", "Protein g", "Fat g", "kcal"].map((h, i) => (
                <th key={h} className={`${TH} ${i > 1 ? "text-right" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NVIF_EXCHANGE_LISTS.map((r) => (
              <tr key={r.list} className="border-b border-np-line last:border-0">
                <td className="px-3 py-3 text-np-fg">{r.list}</td>
                <td className="px-3 py-3 text-np-muted">{r.serving}</td>
                <td className={`${TD} text-right`}>{r.carbs}</td>
                <td className={`${TD} text-right`}>{r.protein}</td>
                <td className={`${TD} text-right`}>{r.fat}</td>
                <td className={`${TD} text-right`}>{r.kcal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
