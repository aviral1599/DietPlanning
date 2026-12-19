"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, ChevronLeft, ChevronRight, Copy, FilePlus2, Lock, Pencil, Plus, RefreshCw, Settings2, ShoppingCart, Trash2 } from "lucide-react";
import GroceryList from "@/components/foodbank/GroceryList";
import { RecipeContext } from "@/components/foodbank/RecipeEditor";
import { useRecipeBank } from "@/components/foodbank/useRecipeBank";
import { Meter, Modal, Toggle } from "@/components/foodbank/ui";
import { chartPool, parseAllergies } from "@/lib/foodbank/bank";
import { fmtDate, useDishes, type CustomDishRow } from "@/lib/foodbank/client";
import { chartSummary, dayTotals, defaultPrefs, dishFitsProfile, MEAL_TIME_DEFAULTS, newUid, type ChartDay, type ChartPrefs, type ChartProfile, type PlanItem } from "@/lib/foodbank/engine";
import {
  addEvent,
  dayActivity,
  EVENT_KINDS,
  estimateBurn,
  eventLabel,
  findEvent,
  fmt12,
  KIND_LABELS,
  mealTimeOn,
  moveEvent,
  removeEvent,
  setMealTime,
  updateEvent,
  type EventDraft,
  type Scope,
} from "@/lib/foodbank/schedule";
import { cloneItems, copyDay, copyItemsTo, nearestMeal } from "@/lib/foodbank/copy";
import type { ChartDTO } from "@/lib/foodbank/server";
import { MEAL_TIME_LABELS, type MealTime, type SubjectInfo } from "@/lib/types";
import CalendarView, { type CalendarFilter } from "./CalendarView";
import EventEditor from "./EventEditor";
import CopyToPanel, { type CopyOptions, type CopySource } from "./CopyToPanel";
import ChartGenerator from "./ChartGenerator";
import MealEditor, { type PendingRequest } from "./MealEditor";
import WeekGrid, { type CellRef } from "./WeekGrid";
import { Banner, ChartSkeleton, DownloadMenu, LoadError, MENU_CONTENT, MENU_ITEM, NoChartYet, SaveStatus, Toast, type SaveState } from "./shell/parts";

type View = "week" | "day" | "table";
const VIEW_KEY = "nutriplan:chart-view";
const KIND_DOT: Record<keyof CalendarFilter, string> = {
  meal: "bg-np-olive",
  exercise: "bg-orange-600",
  supplement: "bg-violet-600",
  water: "bg-blue-500",
  note: "bg-np-neutral-fg",
};
/** Static tag in the summary card (Figma: Nutritionist/Tag). */
const TAG = {
  slate: "bg-np-fill text-np-fg",
  lime: "bg-np-lime text-np-lime-fg",
  amber: "bg-np-pending-bg text-np-pending-fg",
};
function Tag({ tone = "slate", children }: { tone?: keyof typeof TAG; children: React.ReactNode }) {
  return <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs ${TAG[tone]}`}>{children}</span>;
}

export default function ChartTab({ reportId, subject }: { reportId: string; subject: SubjectInfo }) {
  const [charts, setCharts] = useState<ChartDTO[] | null>(null);
  const [chart, setChart] = useState<ChartDTO | null>(null);
  const [customRows, setCustomRows] = useState<CustomDishRow[]>([]);
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  const [portalEnabled, setPortalEnabled] = useState(false);
  const [mode, setMode] = useState<"view" | "new" | "settings">("view");
  const [busy, setBusy] = useState(false);
  const [busyDay, setBusyDay] = useState<number | null>(null);
  const [week, setWeek] = useState(0);
  const [sel, setSel] = useState<CellRef | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [conflict, setConflict] = useState(false);
  const [grocery, setGrocery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Calendar
  const [view, setView] = useState<View>("week");
  const [dayIdx, setDayIdx] = useState(0);
  const [evSel, setEvSel] = useState<{ day: number; uid?: string; time?: string } | null>(null);
  const [filters, setFilters] = useState<CalendarFilter>({ meal: true, exercise: true, supplement: true, water: true, note: true });
  const [menuOpen, setMenuOpen] = useState(false);
  const [undoMsg, setUndoMsg] = useState<string | null>(null);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(VIEW_KEY);
    } catch {
      /* storage blocked */
    }
    if (saved === "week" || saved === "day" || saved === "table") setView(saved);
    else if (window.innerWidth < 768) setView("day");
  }, []);
  const changeView = (v: View) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* storage blocked */
    }
  };

  const { all, index, custom, ingredients: customIngredients } = useDishes(customRows);
  const profile: ChartProfile = useMemo(
    () => ({
      dietType: subject.dietType,
      conditions: subject.conditions,
      dietPreference: subject.dietPreference,
      allergens: parseAllergies(subject.allergies),
      incomeGroup: subject.incomeGroup,
      glycemicStatus: subject.glycemicStatus,
    }),
    [subject]
  );
  // This chart's client-customised dishes stand in for their originals.
  const pool = useMemo(
    () => (chart ? chartPool({ pool: all, custom }, chart.id) : all).filter((d) => dishFitsProfile(d, profile, chart?.prefs)),
    [all, custom, profile, chart?.prefs, chart?.id]
  );
  // Condition-aware starting point for a new chart (coach can change any of it).
  const newDefaults = useMemo(() => {
    const p = defaultPrefs(profile, 7);
    return { focusTags: p.focusTags, avoidTags: p.avoidTags, nonVegDays: p.nonVegDays };
  }, [profile]);

  // ---- loading ----------------------------------------------------------------
  const loadRequests = useCallback(async () => {
    const r = await fetch("/api/requests?status=pending").then((x) => x.json()).catch(() => ({ requests: [] }));
    setRequests(r.requests ?? []);
  }, []);

  useEffect(() => {
    setLoadError(false);
    (async () => {
      const [c, d, p] = await Promise.all([
        fetch(`/api/reports/${reportId}/charts`).then((r) => r.json()),
        fetch("/api/foodbank/dishes").then((r) => r.json()),
        fetch(`/api/reports/${reportId}/portal`).then((r) => r.json()),
      ]);
      setCharts(c.charts ?? []);
      setChart(c.charts?.[0] ?? null);
      setCustomRows(d.dishes ?? []);
      setPortalEnabled(!!p.portal?.enabled);
      if (!c.charts?.length) setMode("new");
      loadRequests();
    })().catch(() => setLoadError(true));
    const t = setInterval(loadRequests, 60_000);
    return () => clearInterval(t);
  }, [reportId, loadRequests, loadKey]);

  // ---- autosave queue (one request in flight, latest edits win) -------------
  const versionRef = useRef(0);
  const pendingRef = useRef<Record<string, unknown> | null>(null);
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chartIdRef = useRef<string | null>(null);
  const failedRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    versionRef.current = chart?.version ?? 0;
    chartIdRef.current = chart?.id ?? null;
  }, [chart?.id, chart?.version]);
  useEffect(() => {
    failedRef.current = null; // a failed save belongs to the chart it was made on
  }, [chart?.id]);

  const flush = useCallback(async () => {
    if (inFlight.current || !pendingRef.current || !chartIdRef.current) return;
    // Edits from a save that failed ride along with the next one (newer edits win).
    const patch = { ...(failedRef.current ?? {}), ...pendingRef.current };
    failedRef.current = null;
    pendingRef.current = null;
    inFlight.current = true;
    setSaveState("saving");
    try {
      const res = await fetch(`/api/charts/${chartIdRef.current}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...patch, baseVersion: versionRef.current }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setConflict(true);
        setSaveState("error");
      } else if (!res.ok) {
        failedRef.current = patch;
        setSaveState("error");
      } else {
        versionRef.current = data.chart.version;
        setChart((c) => (c ? { ...c, version: data.chart.version, updatedAt: data.chart.updatedAt, shared: data.chart.shared } : c));
        setSaveState("saved");
      }
    } catch {
      failedRef.current = patch;
      setSaveState("error");
    } finally {
      inFlight.current = false;
      if (pendingRef.current) flush();
    }
  }, []);

  const queueSave = useCallback(
    (patch: Record<string, unknown>) => {
      pendingRef.current = { ...(pendingRef.current ?? {}), ...patch };
      setSaveState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 700);
    },
    [flush]
  );

  /** Send the edits from a failed save again (newer edits win). */
  const retrySave = () => {
    if (!failedRef.current) return;
    pendingRef.current = pendingRef.current ?? {};
    if (timer.current) clearTimeout(timer.current);
    flush();
  };

  const setDays = (days: ChartDay[]) => {
    setChart((c) => (c ? { ...c, days } : c));
    queueSave({ days });
  };

  // ---- calendar edits (undoable) ---------------------------------------------
  const history = useRef<ChartDay[][]>([]);
  useEffect(() => {
    history.current = [];
  }, [chart?.id]);
  const commitDays = (next: ChartDay[], msg: string) => {
    const c = chartRef.current;
    if (!c) return;
    history.current = [...history.current.slice(-29), c.days];
    setDays(next);
    flash(msg);
    setUndoMsg(msg);
  };
  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return flash("Nothing to undo");
    setDays(prev);
    setUndoMsg(null);
    flash("Undone");
  };
  const selectMeal = (day: number, meal: MealTime) => {
    setSel({ day, meal });
    setEvSel(null);
    setDayIdx(day);
  };
  const selectEvent = (day: number, uid: string) => {
    setEvSel({ day, uid });
    setSel(null);
    setDayIdx(day);
  };
  const createAt = (day: number, time: string) => {
    setEvSel({ day, time });
    setSel(null);
    setDayIdx(day);
  };
  const moveMeal = (day: number, meal: MealTime, time: string) => {
    const c = chartRef.current;
    if (!c) return;
    commitDays(setMealTime(c.days, day, meal, time, c.mealTimes), `${MEAL_TIME_LABELS[meal]} moved to ${fmt12(time)} on day ${day + 1}`);
  };
  const mealTimeForAll = (meal: MealTime, time: string) => {
    const c = chartRef.current;
    if (!c) return;
    history.current = [...history.current.slice(-29), c.days];
    const mealTimes = { ...c.mealTimes, [meal]: time };
    const days = c.days.map((d) => {
      if (!d.times?.[meal]) return d;
      const times = { ...d.times };
      delete times[meal];
      return { ...d, times: Object.keys(times).length ? times : undefined };
    });
    setChart({ ...c, mealTimes, days });
    queueSave({ mealTimes, days });
    flash(`${MEAL_TIME_LABELS[meal]} is now at ${fmt12(time)} every day`);
  };
  const onMoveEvent = (from: number, uid: string, to: number, time: string) => {
    const c = chartRef.current;
    const ev = c && findEvent(c.days, from, uid);
    if (!c || !ev) return;
    commitDays(moveEvent(c.days, from, uid, to, time), `${eventLabel(ev)} moved to ${fmt12(time)}${to !== from ? ` on day ${to + 1}` : ""}`);
    setEvSel((s) => (s?.uid === uid ? { day: to, uid } : s));
  };
  const onResizeEvent = (day: number, uid: string, minutes: number) => {
    const c = chartRef.current;
    const ev = c && findEvent(c.days, day, uid);
    if (!c || !ev) return;
    const patch = ev.kind === "exercise" ? { minutes, kcal: estimateBurn(minutes, ev.intensity) } : { minutes };
    commitDays(updateEvent(c.days, day, uid, patch, "one"), `${ev.kind === "water" ? "Water" : ev.title} now ${minutes} min`);
  };
  const onCreateEvent = (draft: EventDraft, targetDays: number[]) => {
    const c = chartRef.current;
    if (!c || !evSel) return;
    const { days, uids } = addEvent(c.days, targetDays, draft);
    const n = targetDays.length;
    commitDays(days, `Added ${draft.kind === "water" ? "water" : draft.title} to ${n > 1 ? `${n} days` : `day ${targetDays[0] + 1}`}`);
    setEvSel(uids[evSel.day] ? { day: evSel.day, uid: uids[evSel.day] } : null);
  };
  const onUpdateEvent = (patch: Partial<EventDraft>, scope: Scope) => {
    const c = chartRef.current;
    if (!c || !evSel?.uid) return;
    commitDays(updateEvent(c.days, evSel.day, evSel.uid, patch, scope), scope === "all" ? "Saved for every day it repeats" : `Saved for day ${evSel.day + 1}`);
  };
  const onDeleteEvent = (scope: Scope) => {
    const c = chartRef.current;
    if (!c || !evSel?.uid) return;
    const ev = findEvent(c.days, evSel.day, evSel.uid);
    commitDays(removeEvent(c.days, evSel.day, evSel.uid, scope), `Deleted ${ev ? eventLabel(ev) : "item"}${scope === "all" ? " from every day" : ""}`);
    setEvSel(null);
  };

  // ---- actions -----------------------------------------------------------------
  const replaceChart = (c: ChartDTO) => {
    setChart(c);
    setCharts((list) => (list ? [c, ...list.filter((x) => x.id !== c.id)] : [c]));
    versionRef.current = c.version;
    failedRef.current = null;
    setConflict(false);
  };

  const generate = async (prefs: Partial<ChartPrefs>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${reportId}/charts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      replaceChart(data.chart);
      setWeek(0);
      setSel(null);
      setMode("view");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not generate the chart.");
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async (body: { day?: number; prefs?: Partial<ChartPrefs> }) => {
    if (!chart) return;
    if (timer.current) clearTimeout(timer.current);
    await flush();
    if (typeof body.day === "number") setBusyDay(body.day);
    else setBusy(true);
    try {
      const res = await fetch(`/api/charts/${chart.id}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      replaceChart(data.chart);
      setMode("view");
      if (body.prefs) setWeek(0);
    } catch {
      setError("Regeneration failed.");
    } finally {
      setBusy(false);
      setBusyDay(null);
    }
  };

  const reload = async () => {
    if (!chart) return;
    const data = await fetch(`/api/charts/${chart.id}`).then((r) => r.json());
    if (data.chart) replaceChart(data.chart);
  };

  // ---- recipe editing (customise for client / save as new / replace) --------
  const chartRef = useRef(chart);
  chartRef.current = chart;
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const recipeChart = useMemo(
    () =>
      chart
        ? {
            id: chart.id,
            flush: async () => {
              if (timer.current) clearTimeout(timer.current);
              await flush();
            },
            swapDish: (fromId: string, toId: string) => {
              const c = chartRef.current;
              if (!c) return;
              const days = c.days.map((d) => ({
                ...d,
                meals: Object.fromEntries(
                  Object.entries(d.meals).map(([m, items]) => [
                    m,
                    items.map((it) => ({
                      ...it,
                      dishId: it.dishId === fromId ? toId : it.dishId,
                      alts: it.alts?.map((a) => (a.dishId === fromId ? { ...a, dishId: toId } : a)),
                    })),
                  ])
                ) as ChartDay["meals"],
              }));
              setChart({ ...c, days });
              queueSave({ days });
            },
            reload: () => reloadRef.current(),
          }
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chart?.id, flush, queueSave]
  );
  const recipeActions = useRecipeBank({ customIngredients, setCustomRows, chart: recipeChart });

  const resolveRequest = async (id: string, decision: "approve" | "reject", note: string) => {
    if (timer.current) clearTimeout(timer.current);
    await flush();
    const res = await fetch(`/api/requests/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, coachNote: note }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error ?? "Could not resolve the request.");
    await Promise.all([loadRequests(), reload()]);
  };

  const toggleShare = async (shared: boolean) => {
    if (!chart) return;
    setChart({ ...chart, shared });
    const res = await fetch(`/api/charts/${chart.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shared }),
    });
    if (!res.ok) setChart({ ...chart, shared: !shared });
  };

  const deleteChart = async () => {
    if (!chart) return;
    setConfirmDelete(false);
    await fetch(`/api/charts/${chart.id}`, { method: "DELETE" });
    const rest = (charts ?? []).filter((c) => c.id !== chart.id);
    setCharts(rest);
    setChart(rest[0] ?? null);
    setSel(null);
    if (!rest.length) setMode("new");
  };

  // ---- copy & paste (⌘C / ⌘V, Copy / Paste buttons) ------------------------------
  // The clipboard lives in localStorage so dishes can also be pasted into
  // another client's chart.
  const CLIP_KEY = "nutriplan:chart-clipboard";
  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((n) => (n === msg ? null : n)), 3500);
  };
  const clipRef = useRef<PlanItem[] | null>(null);
  const [clipLabel, setClipLabel] = useState<string | null>(null);
  const labelFor = (items: PlanItem[]) => {
    const first = index[items[0]?.dishId]?.name ?? "1 dish";
    return items.length > 1 ? `${first} + ${items.length - 1} more` : first;
  };
  const readClip = (): PlanItem[] | null => {
    let clip = clipRef.current;
    try {
      const raw = localStorage.getItem(CLIP_KEY);
      if (raw) clip = JSON.parse(raw) as PlanItem[];
    } catch {
      /* use memory copy */
    }
    return clip?.length ? clip : null;
  };
  useEffect(() => {
    const c = readClip();
    if (c && c.some((i) => index[i.dishId])) setClipLabel(labelFor(c.filter((i) => index[i.dishId])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  const copyItems = (items: PlanItem[]) => {
    if (!items.length) return;
    try {
      localStorage.setItem(CLIP_KEY, JSON.stringify(items));
    } catch {
      /* storage blocked — fall back to memory */
    }
    clipRef.current = items;
    setClipLabel(labelFor(items));
    flash(`Copied ${labelFor(items)} — select another meal and press ⌘V`);
  };
  const pasteInto = (dayNum: number, meal: MealTime) => {
    const c = chartRef.current;
    const clip = readClip();
    if (!c || !clip) return;
    const pasted = cloneItems(clip.filter((i) => index[i.dishId])).map((i) => ({ ...i, alts: i.alts?.filter((a) => index[a.dishId]) }));
    if (!pasted.length) return flash("Those dishes aren't available in this food bank.");
    const misfit = pasted.filter((i) => !dishFitsProfile(index[i.dishId], profile, c.prefs)).map((i) => index[i.dishId].name);
    const days = c.days.map((d) => (d.day === dayNum ? { ...d, meals: { ...d.meals, [meal]: [...(d.meals[meal] ?? []), ...pasted] } } : d));
    commitDays(
      days,
      `Pasted ${labelFor(pasted)} into ${MEAL_TIME_LABELS[meal]}, day ${dayNum + 1}` +
        (misfit.length ? ` — note: ${misfit.join(", ")} may not suit this client's diet or allergies` : "")
    );
  };
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
    const k = e.key.toLowerCase();
    if (k !== "c" && k !== "v") return;
    const t = e.target as HTMLElement | null;
    if (t && (t.closest("input, textarea, select, [contenteditable=true]") || t.isContentEditable)) return;
    if (k === "c" && window.getSelection()?.toString()) return; // let normal text copy work
    const c = chartRef.current;
    if (!c || !sel) return;
    const day = c.days.find((d) => d.day === sel.day);
    if (!day) return;
    const items = day.meals[sel.meal] ?? [];
    if (k === "c") {
      const picked = sel.uid ? items.filter((i) => i.uid === sel.uid) : items;
      if (!picked.length) return;
      e.preventDefault();
      copyItems(picked);
      return;
    }
    if (!readClip()) return;
    e.preventDefault();
    pasteInto(sel.day, sel.meal);
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ---- copy to other days / meals, duplicate by ⌥-drag ------------------------------
  const [copyReq, setCopyReq] = useState<{ source: CopySource; items?: PlanItem[] } | null>(null);
  const openCopyItems = (day: number, meal: MealTime, items: PlanItem[]) =>
    setCopyReq({ source: { kind: "items", day, meal, label: labelFor(items) }, items });
  const openCopyDay = (day: number) => setCopyReq({ source: { kind: "day", day } });
  const applyCopy = (opts: CopyOptions) => {
    const c = chartRef.current;
    if (!c || !copyReq) return;
    const n = opts.days.length;
    const where = `${n} day${n > 1 ? "s" : ""}`;
    if (copyReq.source.kind === "day") {
      commitDays(copyDay(c.days, copyReq.source.day, opts.days, { schedule: opts.schedule }), `Copied day ${copyReq.source.day + 1} to ${where}`);
    } else {
      commitDays(
        copyItemsTo(c.days, copyReq.items ?? [], opts.days, opts.meal, opts.mode),
        `Copied ${copyReq.source.label} to ${MEAL_TIME_LABELS[opts.meal]} on ${where}`
      );
    }
    setCopyReq(null);
  };
  const onDuplicateMeal = (fromDay: number, meal: MealTime, toDay: number, time: string) => {
    const c = chartRef.current;
    const src = c?.days.find((d) => d.day === fromDay);
    const dst = c?.days.find((d) => d.day === toDay);
    if (!c || !src || !dst) return;
    const items = src.meals[meal] ?? [];
    if (!items.length) return flash("That meal is empty — nothing to copy.");
    const target = nearestMeal(dst, time, c.mealTimes);
    if (target === meal && toDay === fromDay) return;
    commitDays(copyItemsTo(c.days, items, [toDay], target, "add"), `Copied ${MEAL_TIME_LABELS[meal]} to ${MEAL_TIME_LABELS[target]} on day ${toDay + 1}`);
  };
  const onDuplicateEvent = (fromDay: number, uid: string, toDay: number, time: string) => {
    const c = chartRef.current;
    const ev = c && findEvent(c.days, fromDay, uid);
    if (!c || !ev) return;
    const draft: EventDraft = { ...ev, time };
    delete (draft as Partial<typeof ev>).uid;
    delete (draft as Partial<typeof ev>).series;
    commitDays(addEvent(c.days, [toDay], draft).days, `Copied ${eventLabel(ev)} to day ${toDay + 1} at ${fmt12(time)}`);
  };

  // ---- calendar shortcuts: D / W / T views, ← → navigate, N new, Delete, ⌘Z ----
  const calKeyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  calKeyRef.current = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.closest("input, textarea, select, [contenteditable=true]") || t.isContentEditable)) return;
    if (mode !== "view" || !chart || grocery) return;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      undo();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") {
      setSel(null);
      setEvSel(null);
      setMenuOpen(false);
    } else if (k === "d" || k === "D") changeView("day");
    else if (k === "w" || k === "W") changeView("week");
    else if (k === "t" || k === "T") changeView("table");
    else if (k === "ArrowLeft") go(-1);
    else if (k === "ArrowRight") go(1);
    else if ((k === "n" || k === "N") && view !== "table") {
      e.preventDefault();
      createAt(Math.min(dayIdx, chart.days.length - 1), "09:00");
    } else if ((k === "Delete" || k === "Backspace") && evSel?.uid) {
      e.preventDefault();
      const ev = findEvent(chart.days, evSel.day, evSel.uid);
      commitDays(removeEvent(chart.days, evSel.day, evSel.uid, "one"), `Deleted ${ev ? eventLabel(ev) : "item"} from day ${evSel.day + 1}`);
      setEvSel(null);
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => calKeyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ---- derived -----------------------------------------------------------------
  const chartRequests = requests.filter((r) => r.chartId === chart?.id);
  const pendingCells = new Set(chartRequests.map((r) => `${r.day}:${r.meal}`));
  const weeks = chart ? Math.ceil(chart.days.length / 7) : 0;
  const weekDays = chart ? chart.days.slice(week * 7, week * 7 + 7) : [];
  const summary = chart ? chartSummary(chart.days, index) : null;
  const selDay = chart && sel ? chart.days.find((d) => d.day === sel.day) : undefined;
  const curIdx = chart ? Math.max(0, Math.min(dayIdx, chart.days.length - 1)) : 0;
  const curDay = chart?.days[curIdx];
  const calDays = view === "day" ? (curDay ? [curDay] : []) : weekDays;
  const shown = view === "day" && curDay ? dayTotals(curDay, index) : summary?.avg;
  const activity = (() => {
    if (!chart) return { burned: 0, exerciseMin: 0 };
    const list = view === "day" && curDay ? [curDay] : chart.days;
    const n = Math.max(1, list.length);
    const tot = list.reduce((a, d) => {
      const x = dayActivity(d);
      return { burned: a.burned + x.burned, exerciseMin: a.exerciseMin + x.exerciseMin };
    }, { burned: 0, exerciseMin: 0 });
    return { burned: Math.round(tot.burned / n), exerciseMin: Math.round(tot.exerciseMin / n) };
  })();
  const evDay = chart && evSel ? chart.days.find((d) => d.day === evSel.day) : undefined;
  const evObj = chart && evSel?.uid ? findEvent(chart.days, evSel.day, evSel.uid) : undefined;
  function go(dir: 1 | -1) {
    if (!chart) return;
    if (view === "day") {
      const n = Math.max(0, Math.min(chart.days.length - 1, curIdx + dir));
      setDayIdx(n);
      setWeek(Math.floor(n / 7));
    } else {
      const n = Math.max(0, Math.min(weeks - 1, week + dir));
      setWeek(n);
      setDayIdx(n * 7);
    }
  }

  if (charts === null) {
    return loadError ? <LoadError onRetry={() => setLoadKey((k) => k + 1)} /> : <ChartSkeleton />;
  }

  if (mode !== "view" || !chart) {
    if (!chart && mode === "new" && !creating && !busy) {
      return <NoChartYet clientName={subject.clientName} onCreate={() => setCreating(true)} />;
    }
    return (
      <div className="card p-6">
        <h2 className="text-lg font-medium tracking-[-0.01em] text-np-fg">
          {mode === "settings" ? "Regenerate with new settings" : "Create a diet chart"}
        </h2>
        <p className="mb-5 mt-1 text-sm text-np-muted">
          Builds a day-by-day plan of real dishes from the food bank, sized to{" "}
          <b className="font-medium text-np-fg">{subject.clientName}</b>’s targets and rotated so dishes don’t repeat too often.
          {mode === "settings" && " Locked dishes are kept."}
        </p>
        {error && (
          <div className="mb-4">
            <Banner tone="red">{error}</Banner>
          </div>
        )}
        <ChartGenerator
          initial={mode === "settings" ? chart?.prefs : newDefaults}
          dietPreference={subject.dietPreference}
          dishes={all}
          profile={profile}
          clientName={subject.clientName}
          busy={busy}
          submitLabel={mode === "settings" ? "Regenerate chart" : "Generate diet chart"}
          onSubmit={(prefs) => (mode === "settings" ? regenerate({ prefs }) : generate(prefs))}
          onCancel={chart ? () => setMode("view") : () => setCreating(false)}
        />
      </div>
    );
  }

  const fmtLong = (iso: string) => fmtDate(iso, { day: "numeric", month: "short", year: "numeric" });
  const navLabel =
    view === "day" && curDay
      ? `Day ${curDay.day + 1} · ${fmtDate(curDay.date, { weekday: "long", day: "numeric", month: "short" })}`
      : weekDays.length
        ? `${weeks > 1 ? `Week ${week + 1} · ` : ""}${fmtDate(weekDays[0].date, { day: "numeric" })} – ${fmtDate(weekDays[weekDays.length - 1].date, { day: "numeric", month: "short" })}`
        : "";
  const prevDisabled = view === "day" ? curIdx === 0 : week === 0;
  const nextDisabled = view === "day" ? curIdx >= chart.days.length - 1 : week >= weeks - 1;
  const copyDayOf = (d: number) => {
    const day = chart.days.find((x) => x.day === d);
    return `Day ${d + 1}${day ? ` · ${fmtDate(day.date, { weekday: "long", day: "numeric", month: "short" })}` : ""}`;
  };
  const copyTitle = !copyReq ? "" : copyReq.source.kind === "day" ? "Copy a whole day" : "Copy to other days or meals";
  const copySub = !copyReq
    ? ""
    : copyReq.source.kind === "day"
      ? copyDayOf(copyReq.source.day)
      : (() => {
          const d = chart.days.find((x) => x.day === copyReq.source.day);
          return `${MEAL_TIME_LABELS[(copyReq.source as { meal: MealTime }).meal]} · Day ${copyReq.source.day + 1}${d ? ` (${fmtDate(d.date)})` : ""}`;
        })();
  const moreItems: { label: string; icon: typeof RefreshCw; run: () => void; disabled?: boolean }[] = [
    { label: busy ? "Regenerating…" : "Regenerate whole chart", icon: RefreshCw, run: () => regenerate({}), disabled: busy },
    { label: "Chart settings", icon: Settings2, run: () => setMode("settings") },
    { label: "Grocery list", icon: ShoppingCart, run: () => setGrocery(true) },
    { label: `Copy day ${curIdx + 1} to other days`, icon: Copy, run: () => openCopyDay(curIdx) },
    { label: "New chart", icon: FilePlus2, run: () => setMode("new") },
  ];

  return (
    <RecipeContext.Provider value={recipeActions}>
    <div className="space-y-4">
      {/* Chart header (Figma: Diet chart · Week) */}
      <div className="card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
        <div className="min-w-0 flex-1">
          <label className="group flex max-w-full items-center gap-1.5">
            <span className="inline-grid min-w-0 max-w-full">
              <span aria-hidden="true" className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre px-1 text-base font-medium">
                {chart.title || " "}
              </span>
              <input
                size={1}
                className="col-start-1 row-start-1 w-full min-w-[4rem] rounded-md border border-transparent bg-transparent px-1 text-base font-medium text-np-fg outline-none transition hover:border-np-line focus:border-np-fg"
                value={chart.title}
                onChange={(e) => {
                  setChart({ ...chart, title: e.target.value });
                  queueSave({ title: e.target.value });
                }}
                aria-label="Chart title"
              />
            </span>
            <Pencil className="size-3.5 shrink-0 text-np-subtle transition group-hover:text-np-fg" strokeWidth={1.67} aria-hidden="true" />
          </label>
          <div className="mt-0.5 px-1 text-xs text-np-muted">
            {fmtLong(chart.startDate)} – {chart.days.length ? fmtLong(chart.days[chart.days.length - 1].date) : ""} · {chart.days.length} days
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {charts.length > 1 && (
            <div className="relative">
              <select
                className="input h-9 w-auto appearance-none py-0 pl-3 pr-8"
                value={chart.id}
                onChange={(e) => {
                  const c = charts.find((x) => x.id === e.target.value);
                  if (c) {
                    setChart(c);
                    setWeek(0);
                    setSel(null);
                  }
                }}
                aria-label="Choose chart"
              >
                {charts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} · {fmtDate(c.startDate, { day: "numeric", month: "short" })}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-np-muted" strokeWidth={1.67} />
            </div>
          )}
          <SaveStatus state={saveState} onRetry={conflict ? undefined : retrySave} />
          <span className="hidden h-5 w-px bg-np-line sm:block" aria-hidden="true" />
          <Toggle checked={chart.shared} onChange={toggleShare} label={chart.shared ? "Shared with client" : "Share with client"} />
          <DownloadMenu chartId={chart.id} />
          <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenu.Trigger asChild>
              <button className="btn-secondary">
                More
                <ChevronDown className="size-4" strokeWidth={1.67} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className={MENU_CONTENT}>
                {moreItems.map(({ label, icon: I, run, disabled }) => (
                  <DropdownMenu.Item key={label} disabled={disabled} className={MENU_ITEM} onSelect={run}>
                    <I className="size-4" strokeWidth={1.67} />
                    {label}
                  </DropdownMenu.Item>
                ))}
                <DropdownMenu.Separator className="mx-1 my-1 h-px bg-np-line" />
                <DropdownMenu.Item className={`${MENU_ITEM} text-red-600 data-[highlighted]:bg-red-50`} onSelect={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" strokeWidth={1.67} />
                  Delete chart
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      {chart.shared && !portalEnabled && (
        <Banner tone="amber">This chart is marked as shared, but the client doesn’t have portal access yet. Set it up in the Client portal tab.</Banner>
      )}
      {conflict && (
        <Banner
          tone="amber"
          action={
            <button className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-np-line bg-white px-3 text-xs font-medium text-np-fg transition hover:bg-np-fill" onClick={reload}>
              <RefreshCw className="size-3.5" strokeWidth={1.67} />
              Reload
            </button>
          }
        >
          This chart was changed elsewhere (e.g. an approved client request). Reload to continue editing.
        </Banner>
      )}
      {notice && <Toast message={notice} onUndo={undoMsg === notice ? undo : undefined} />}
      {error && (
        <Banner
          tone="red"
          action={
            <button className="inline-flex h-8 shrink-0 items-center rounded-lg bg-np-fill px-3 text-xs font-medium text-np-fg transition hover:bg-np-neutral" onClick={() => setError(null)}>
              Dismiss
            </button>
          }
        >
          {error}
        </Banner>
      )}

      {/* Summary */}
      {summary && (
        <div className="card p-5">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
            <Meter label={view === "day" ? "Energy" : "Avg energy"} value={shown?.kcal ?? 0} target={chart.targets.kcal} unit=" kcal" />
            <Meter
              label="Protein"
              value={shown?.protein ?? 0}
              target={chart.targets.protein}
              unit=" g"
              mode={subject.conditions?.includes("renal") || subject.dietType === "renal" ? "max" : "min"}
            />
            <Meter label="Carbs" value={shown?.carbs ?? 0} target={chart.targets.carbs} unit=" g" mode="max" />
            <Meter label="Fat" value={shown?.fat ?? 0} target={chart.targets.fat} unit=" g" />
            <Meter label="Fibre" value={shown?.fibre ?? 0} target={chart.targets.fibre} unit=" g" mode="min" />
            <Meter
              label="Sodium"
              value={shown?.sodium ?? 0}
              target={(["hypertension", "renal"] as const).some((c) => subject.dietType === c || subject.conditions?.includes(c)) ? 1500 : 2000}
              unit=" mg"
              mode="max"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {view === "day" && curDay && <Tag>Day {curDay.day + 1} · {fmtDate(curDay.date)}</Tag>}
            {activity.burned > 0 && (
              <Tag tone="amber">
                Exercise {activity.exerciseMin} min · −{activity.burned} kcal · net {Math.round((shown?.kcal ?? 0) - activity.burned)} kcal
                {view === "day" ? "" : "/day"}
              </Tag>
            )}
            <Tag tone="lime">{summary.uniqueDishes} different dishes</Tag>
            <Tag>Avg Ca {Math.round(summary.avg.calcium)} mg</Tag>
            <Tag>Avg Fe {summary.avg.iron.toFixed(1)} mg</Tag>
            {chartRequests.length > 0 && <Tag tone="amber">{chartRequests.length} client request{chartRequests.length > 1 ? "s" : ""} pending</Tag>}
          </div>
          <p className="mt-3 text-xs leading-5 text-np-subtle">
            {view === "table"
              ? "Click any meal to edit · click a meal or a dish, then ⌘C / ⌘V to copy & paste · "
              : "Click an empty slot to add exercise, supplements or water · drag to move, hold ⌥ Option while dragging to duplicate · ⌘C / ⌘V copies dishes · "}
            <Lock className="mb-0.5 inline size-3" strokeWidth={1.67} aria-label="Lock" /> {view === "table" ? "locks a dish when regenerating" : "keeps a dish when regenerating"}
          </p>
        </div>
      )}

      {/* Calendar toolbar */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div role="group" aria-label="View" className="inline-flex gap-0.5 rounded-full bg-white p-1">
          {(["week", "day", "table"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => changeView(v)}
              title={`${v[0].toUpperCase()} key`}
              className={`inline-flex h-8 items-center rounded-full px-3.5 text-sm font-medium capitalize transition ${view === v ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"}`}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            className="flex size-8 items-center justify-center rounded-full bg-white text-np-fg transition hover:bg-np-fill disabled:cursor-not-allowed disabled:bg-transparent disabled:text-np-subtle"
            onClick={() => go(-1)}
            disabled={prevDisabled}
            aria-label={view === "day" ? "Previous day" : "Previous week"}
          >
            <ChevronLeft className="size-4" strokeWidth={1.67} />
          </button>
          <button
            className="flex size-8 items-center justify-center rounded-full bg-white text-np-fg transition hover:bg-np-fill disabled:cursor-not-allowed disabled:bg-transparent disabled:text-np-subtle"
            onClick={() => go(1)}
            disabled={nextDisabled}
            aria-label={view === "day" ? "Next day" : "Next week"}
          >
            <ChevronRight className="size-4" strokeWidth={1.67} />
          </button>
          <span className="ml-1.5 whitespace-nowrap text-lg font-medium tracking-[-0.01em] text-np-fg">{navLabel}</span>
        </div>
        {view !== "table" && (
          <div role="group" aria-label="Show on calendar" className="flex min-w-0 flex-wrap gap-1.5">
            {(["meal", ...EVENT_KINDS] as const).map((k) => (
              <button
                key={k}
                aria-pressed={filters[k]}
                onClick={() => setFilters((f) => ({ ...f, [k]: !f[k] }))}
                title={filters[k] ? `Hide ${KIND_LABELS[k].toLowerCase()}` : `Show ${KIND_LABELS[k].toLowerCase()}`}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-sm text-np-fg transition hover:bg-np-fill ${filters[k] ? "" : "text-np-subtle line-through"}`}
              >
                <span className={`size-2 rounded-full ${KIND_DOT[k]} ${filters[k] ? "" : "opacity-40"}`} />
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {view === "day" && curDay && (
            <button className="btn-secondary" onClick={() => openCopyDay(curDay.day)}>
              <Copy className="size-4" strokeWidth={1.67} /> Copy day
            </button>
          )}
          {view === "day" && curDay && (
            <button className="btn-secondary" onClick={() => regenerate({ day: curDay.day })} disabled={busyDay === curDay.day}>
              <RefreshCw className={`size-4 ${busyDay === curDay.day ? "animate-spin" : ""}`} strokeWidth={1.67} /> Regenerate day
            </button>
          )}
          {view !== "table" && (
            <button className="btn-primary" onClick={() => createAt(curIdx, "09:00")} title="N key">
              <Plus className="size-4" strokeWidth={1.67} /> Add
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-4">
        <div className="min-w-0 flex-1">
          {view === "table" ? (
            <WeekGrid
              days={weekDays}
              index={index}
              targets={chart.targets}
              mealTimes={chart.mealTimes}
              selected={sel}
              pendingCells={pendingCells}
              onSelect={(c) => {
                setSel(c);
                setEvSel(null);
                setDayIdx(c.day);
              }}
              onRegenerateDay={(day) => regenerate({ day })}
              busyDay={busyDay}
              onMealTimeChange={(meal: MealTime, time: string) => {
                const mealTimes = { ...chart.mealTimes, [meal]: time };
                setChart({ ...chart, mealTimes });
                queueSave({ mealTimes });
              }}
            />
          ) : (
            <CalendarView
              days={calDays}
              view={view}
              index={index}
              targets={chart.targets}
              chartTimes={chart.mealTimes}
              filters={filters}
              currentDay={curIdx}
              selectedMeal={sel}
              selectedEvent={evSel?.uid ? { day: evSel.day, uid: evSel.uid } : null}
              pendingCells={pendingCells}
              busyDay={busyDay}
              onSelectMeal={selectMeal}
              onSelectEvent={selectEvent}
              onCreate={createAt}
              onOpenDay={(d) => {
                setDayIdx(d);
                changeView("day");
              }}
              onRegenerateDay={(day) => regenerate({ day })}
              onMoveMeal={moveMeal}
              onMoveEvent={onMoveEvent}
              onResizeEvent={onResizeEvent}
              onDuplicateMeal={onDuplicateMeal}
              onDuplicateEvent={onDuplicateEvent}
              onCopyDay={openCopyDay}
            />
          )}
        </div>
        {sel && selDay ? (
          <aside className="fixed inset-x-0 bottom-0 z-40 flex h-[80vh] flex-col overflow-hidden rounded-t-[20px] bg-white shadow-[0_-8px_32px_rgba(0,0,0,0.12)] lg:sticky lg:top-20 lg:z-auto lg:h-[calc(100vh-7rem)] lg:w-[400px] lg:shrink-0 lg:rounded-[20px] lg:shadow-none">
            <div className="min-h-0 flex-1">
              <MealEditor
                key={`${sel.day}:${sel.meal}`}
                day={selDay}
                meal={sel.meal}
                allDays={chart.days}
                index={index}
                choices={chart.choices ?? {}}
                pool={pool}
                profile={profile}
                prefs={chart.prefs}
                targets={chart.targets}
                mealTime={fmt12(mealTimeOn(selDay, sel.meal, chart.mealTimes))}
                pending={chartRequests.filter((r) => r.day === sel.day && r.meal === sel.meal)}
                onChange={(items: PlanItem[]) =>
                  setDays(chart.days.map((d) => (d.day === sel.day ? { ...d, meals: { ...d.meals, [sel.meal]: items } } : d)))
                }
                onResolve={resolveRequest}
                onClose={() => setSel(null)}
                onCopyTo={(items) => openCopyItems(sel.day, sel.meal, items)}
                pasteLabel={clipLabel}
                onPaste={() => pasteInto(sel.day, sel.meal)}
              />
            </div>
            <MealTimeBar
              key={`t-${sel.day}:${sel.meal}`}
              day={selDay}
              meal={sel.meal}
              chartTime={chart.mealTimes[sel.meal] || MEAL_TIME_DEFAULTS[sel.meal]}
              onDay={(t) => moveMeal(sel.day, sel.meal, t)}
              onAll={(t) => mealTimeForAll(sel.meal, t)}
            />
          </aside>
        ) : evSel && evDay ? (
          <aside className="fixed inset-x-0 bottom-0 z-40 h-[80vh] overflow-hidden rounded-t-[20px] bg-white shadow-[0_-8px_32px_rgba(0,0,0,0.12)] lg:sticky lg:top-20 lg:z-auto lg:h-[calc(100vh-7rem)] lg:w-[380px] lg:shrink-0 lg:rounded-[20px] lg:shadow-none">
            <EventEditor
              key={evSel.uid ?? `new-${evSel.day}-${evSel.time}`}
              days={chart.days}
              day={evSel.day}
              event={evObj}
              initialTime={evSel.time}
              chartTimes={chart.mealTimes}
              onCreate={onCreateEvent}
              onUpdate={onUpdateEvent}
              onDelete={onDeleteEvent}
              onMoveMealHere={(meal, time) => {
                moveMeal(evSel.day, meal, time);
                selectMeal(evSel.day, meal);
              }}
              onClose={() => setEvSel(null)}
            />
          </aside>
        ) : null}
      </div>

      {/* Note to client */}
      <div className="card p-5">
        <label className="block text-sm font-medium text-np-fg" htmlFor="chartNotes">Message to client</label>
        <p className="mb-3 mt-0.5 text-xs text-np-muted">Shown in their portal and on the PDF</p>
        <textarea
          id="chartNotes"
          className="input min-h-[120px] leading-6"
          placeholder="e.g. Drink 2.5–3 L water daily. Walk 30 minutes after dinner. Use minimal oil; prefer steaming and grilling."
          value={chart.notes}
          onChange={(e) => {
            setChart({ ...chart, notes: e.target.value });
            queueSave({ notes: e.target.value });
          }}
        />
      </div>

      <Modal
        open={!!copyReq}
        onClose={() => setCopyReq(null)}
        title={
          <>
            {copyTitle}
            <span className="mt-0.5 block text-xs font-normal text-np-muted">{copySub}</span>
          </>
        }
      >
        {copyReq && (
          <CopyToPanel
            key={JSON.stringify(copyReq.source)}
            days={chart.days}
            source={copyReq.source}
            onApply={applyCopy}
            onCancel={() => setCopyReq(null)}
          />
        )}
      </Modal>

      <Modal open={grocery} onClose={() => setGrocery(false)} title="Grocery list" wide>
        <GroceryList days={chart.days} index={index} />
      </Modal>

      {/* Delete confirmation (Figma: Nutritionist/Confirm dialog) */}
      <Dialog.Root open={confirmDelete} onOpenChange={setConfirmDelete}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white p-6 shadow-xl focus:outline-none">
            <Dialog.Title className="text-base font-medium text-np-fg">Delete “{chart.title}”?</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-np-muted">
              The chart and its schedule will be deleted for you and the client. This can’t be undone.
            </Dialog.Description>
            <div className="mt-5 flex justify-end gap-2">
              <Dialog.Close asChild>
                <button className="btn-secondary">Cancel</button>
              </Dialog.Close>
              <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={deleteChart}>
                Delete
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
    </RecipeContext.Provider>
  );
}

/** Footer under the meal editor: this day's time for the meal, or every day's. */
function MealTimeBar({
  day,
  meal,
  chartTime,
  onDay,
  onAll,
}: {
  day: ChartDay;
  meal: MealTime;
  chartTime: string;
  onDay: (time: string) => void;
  onAll: (time: string) => void;
}) {
  const current = day.times?.[meal] ?? chartTime;
  const [value, setValue] = useState(current);
  const custom = !!day.times?.[meal];
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-np-line px-4 py-3 text-xs text-np-muted">
      <label className="flex items-center gap-2">
        <span className="font-medium text-np-fg">Time on day {day.day + 1}</span>
        <input
          type="time"
          step={300}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => value && value !== current && onDay(value)}
          onKeyDown={(e) => e.key === "Enter" && value && value !== current && onDay(value)}
          className="h-7 rounded-lg border border-np-line bg-white px-2 text-xs text-np-fg outline-none transition focus:border-np-fg"
        />
      </label>
      {custom ? (
        <button className="font-medium text-np-fg underline-offset-2 hover:underline" onClick={() => onDay(chartTime)}>
          Reset to {fmt12(chartTime)}
        </button>
      ) : (
        <span>Same as every day</span>
      )}
      {value !== chartTime && (
        <button className="ml-auto font-medium text-np-fg underline-offset-2 hover:underline" onClick={() => onAll(value)}>
          Use {fmt12(value)} every day
        </button>
      )}
    </div>
  );
}
