import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronUp, FolderPlus, MoreHorizontal, Play, Plus, Search } from "lucide-react";
import { DEFAULT_FOLDER_ID } from "@/lib/mock-data";
import { filterExercises } from "@/lib/exercise-logic";
import { linkWithBelow, moveItem, normalizeSupersets, unlinkBelow, validateRoutine } from "@/lib/routine-logic";
import { newId, useWorkout } from "@/lib/workout-store";
import type { Exercise, Folder, Routine, RoutineExercise } from "@/lib/workout-types";

export const Route = createFileRoute("/routines")({
  head: () => ({
    meta: [
      { title: "Routines · Liftlog" },
      { name: "description", content: "Build, organize and start saved workout routines." },
      { property: "og:title", content: "Routines · Liftlog" },
      { property: "og:description", content: "Build, organize and start saved workout routines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoutinesPage,
});

const SUPERSET_COLORS = ["var(--superset-1)", "var(--superset-2)", "var(--superset-3)"];
const REST_CHOICES = [30, 45, 60, 90, 120, 150, 180, 240, 300];
const fmtRest = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);

/* ---------- Small UI building blocks ---------- */

interface MenuItem { label: string; onClick: () => void; danger?: boolean; hidden?: boolean }

function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const visible = items.filter((i) => !i.hidden);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><MoreHorizontal className="size-5" /></button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-[70] mt-1 min-w-56 rounded-xl border border-border bg-background py-1 shadow-lg">
          {visible.map((i) => (
            <button key={i.label} role="menuitem" type="button" onClick={() => { setOpen(false); i.onClick(); }}
              className={`block w-full px-4 py-2.5 text-left text-sm font-medium hover:bg-muted ${i.danger ? "text-failure" : "text-foreground"}`}>{i.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl bg-background p-5 shadow-xl">
        <h2 className="text-lg font-extrabold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function NameDialog({ title, initial, onSave, onClose }: { title: string; initial: string; onSave: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState(initial);
  const valid = name.trim().length > 0;
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (valid) onSave(name.trim()); }}>
        <input aria-label="Folder name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Folder name"
          className="mt-3 h-12 w-full rounded-xl bg-muted px-4 text-base font-semibold outline-hidden focus:ring-2 focus:ring-primary" />
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl bg-muted text-sm font-bold">Cancel</button>
          <button type="submit" disabled={!valid} className="h-11 flex-1 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50">Save</button>
        </div>
      </form>
    </Dialog>
  );
}

interface ConfirmState { title: string; message: string; label: string; danger?: boolean; run: () => void }

function ConfirmDialog({ c, onClose }: { c: ConfirmState; onClose: () => void }) {
  return (
    <Dialog title={c.title} onClose={onClose}>
      <p className="mt-2 text-sm text-muted-foreground">{c.message}</p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl bg-muted text-sm font-bold">Cancel</button>
        <button type="button" onClick={() => { onClose(); c.run(); }}
          className={`h-11 flex-1 rounded-xl text-sm font-bold ${c.danger ? "bg-failure text-white" : "bg-primary text-primary-foreground"}`}>{c.label}</button>
      </div>
    </Dialog>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);
  return (
    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {label}
      <input inputMode="numeric" value={text}
        onChange={(e) => { const t = e.target.value.replace(/\D/g, "").slice(0, 3); setText(t); if (t !== "") onChange(Number(t)); }}
        onBlur={() => setText(String(value))}
        className="h-10 w-full rounded-lg bg-muted text-center text-base font-bold tabular-nums normal-case tracking-normal text-foreground outline-hidden focus:ring-2 focus:ring-primary" />
    </label>
  );
}

/* ---------- Exercise picker (inside builder) ---------- */

function ExercisePicker({ counts, onPick, onClose }: { counts: Map<string, number>; onPick: (e: Exercise) => void; onClose: () => void }) {
  const { state } = useWorkout();
  const [query, setQuery] = useState("");
  const results = useMemo(() => filterExercises(state.exercises, query, "", "").slice(0, 80), [state.exercises, query]);
  return (
    <div className="fixed inset-0 z-[75] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Add exercises">
      <div className="border-b border-border">
        <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search exercises" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, muscle or equipment"
              className="h-10 w-full rounded-xl bg-muted pl-9 pr-3 text-sm font-medium outline-hidden focus:ring-2 focus:ring-primary" />
          </div>
          <button type="button" onClick={onClose} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Done</button>
        </div>
      </div>
      <ul className="mx-auto w-full max-w-xl flex-1 divide-y divide-border overflow-y-auto px-4">
        {results.length === 0 && <li className="py-10 text-center text-sm text-muted-foreground">No exercises match “{query}”.</li>}
        {results.map((e) => {
          const n = counts.get(e.id) ?? 0;
          return (
            <li key={e.id}>
              <button type="button" onClick={() => onPick(e)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{e.muscle} · {e.equipment}</span>
                </span>
                {n > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">Added ×{n}</span>}
                <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Plus className="size-4" /></span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Routine builder ---------- */

type Draft = RoutineExercise & { key: string };
const toDraft = (e: RoutineExercise): Draft => ({ ...e, key: newId("k") });

function RoutineBuilder({ routine, folderId, onClose }: { routine: Routine | null; folderId: string; onClose: () => void }) {
  const { state, dispatch } = useWorkout();
  const [name, setName] = useState(routine?.name ?? "");
  const [folder, setFolder] = useState(routine?.folderId ?? folderId);
  const [items, setItems] = useState<Draft[]>(() => routine?.exercises.map(toDraft) ?? []);
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const names = useMemo(() => new Map(state.exercises.map((e) => [e.id, e.name])), [state.exercises]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((i) => m.set(i.exerciseId, (m.get(i.exerciseId) ?? 0) + 1));
    return m;
  }, [items]);
  const groupIds = [...new Set(items.map((i) => i.supersetGroup).filter((g): g is string => !!g))];

  const patch = (key: string, p: Partial<RoutineExercise>) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const move = (i: number, to: number) => setItems((l) => normalizeSupersets(moveItem(l, i, to)) as Draft[]);
  const remove = (key: string) => setItems((l) => normalizeSupersets(l.filter((i) => i.key !== key)) as Draft[]);
  const link = (i: number) => { const g = newId("g"); setItems((l) => linkWithBelow(l, i, g) as Draft[]); };
  const unlink = (i: number) => { const g = newId("g"); setItems((l) => unlinkBelow(l, i, g) as Draft[]); };
  const add = (e: Exercise) => { setError(null); setItems((l) => [...l, toDraft({ exerciseId: e.id, sets: 3, repMin: 8, repMax: 12, restSeconds: e.defaultRestSeconds })]); };

  const save = () => {
    const exercises: RoutineExercise[] = (normalizeSupersets(items) as Draft[]).map(({ key: _key, ...rest }) => rest);
    const problem = validateRoutine(name, exercises);
    if (problem) { setError(problem); return; }
    const folderValid = state.folders.some((f) => f.id === folder);
    dispatch({ type: "saveRoutine", routine: { id: routine?.id ?? newId("r"), name: name.trim(), folderId: folderValid ? folder : DEFAULT_FOLDER_ID, exercises } });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label={routine ? "Edit routine" : "New routine"}>
      <div className="border-b border-border">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between px-4 py-3">
          <button type="button" onClick={onClose} className="py-2 text-sm font-semibold text-muted-foreground">Cancel</button>
          <h2 className="font-extrabold">{routine ? "Edit Routine" : "New Routine"}</h2>
          <button type="button" onClick={save} className="rounded-xl bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-[var(--shadow-primary)]">Save</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-xl space-y-3 px-4 py-4">
          <input aria-label="Routine name" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} maxLength={50} placeholder="Routine name"
            className="h-12 w-full rounded-xl bg-muted px-4 text-lg font-extrabold outline-hidden focus:ring-2 focus:ring-primary" />
          <label className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
            Folder
            <select value={folder} onChange={(e) => setFolder(e.target.value)} className="h-10 flex-1 rounded-xl bg-muted px-3 text-sm font-semibold text-foreground outline-hidden focus:ring-2 focus:ring-primary">
              {state.folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>

          {items.length === 0 && (
            <div className="rounded-2xl bg-card p-6 text-center">
              <p className="font-bold">No exercises yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Add the exercises you want in this routine.</p>
            </div>
          )}

          <ul className="space-y-3">
            {items.map((it, i) => {
              const gi = it.supersetGroup ? groupIds.indexOf(it.supersetGroup) : -1;
              const color = gi >= 0 ? SUPERSET_COLORS[gi % SUPERSET_COLORS.length] ?? null : null;
              const linkedBelow = !!it.supersetGroup && items[i + 1]?.supersetGroup === it.supersetGroup;
              const choices = REST_CHOICES.includes(it.restSeconds) ? REST_CHOICES : [...REST_CHOICES, it.restSeconds].sort((a, b) => a - b);
              return (
                <li key={it.key} className="relative rounded-2xl bg-card p-3 pl-4">
                  {color && <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 rounded-l-2xl" style={{ background: color }} />}
                  <div className="flex items-center gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{names.get(it.exerciseId) ?? "Unknown exercise"}</p>
                      {color && <p className="text-xs font-bold" style={{ color }}>Superset</p>}
                    </div>
                    <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)} className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronUp className="size-5" /></button>
                    <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, i + 1)} className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronDown className="size-5" /></button>
                    <Menu label={`Options for ${names.get(it.exerciseId) ?? "exercise"}`} items={[
                      { label: "Link as Superset with below", onClick: () => link(i), hidden: linkedBelow || i === items.length - 1 },
                      { label: "Unlink from below", onClick: () => unlink(i), hidden: !linkedBelow },
                      { label: "Remove exercise", onClick: () => remove(it.key), danger: true },
                    ]} />
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    <NumField label="Sets" value={it.sets} onChange={(n) => patch(it.key, { sets: n })} />
                    <NumField label="Min reps" value={it.repMin} onChange={(n) => patch(it.key, { repMin: n })} />
                    <NumField label="Max reps" value={it.repMax} onChange={(n) => patch(it.key, { repMax: n })} />
                    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Rest
                      <select value={it.restSeconds} onChange={(e) => patch(it.key, { restSeconds: Number(e.target.value) })}
                        className="h-10 w-full rounded-lg bg-muted px-1 text-center text-base font-bold normal-case tracking-normal text-foreground outline-hidden focus:ring-2 focus:ring-primary">
                        {choices.map((c) => <option key={c} value={c}>{fmtRest(c)}</option>)}
                      </select>
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>

          <button type="button" onClick={() => setPicker(true)} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground"><Plus className="size-5" />Add Exercise</button>
          {error && <p role="alert" className="rounded-xl bg-muted px-4 py-3 text-sm font-semibold text-failure">{error}</p>}
        </div>
      </div>
      {picker && <ExercisePicker counts={counts} onPick={add} onClose={() => setPicker(false)} />}
    </div>
  );
}

/* ---------- Page ---------- */

function RoutinesPage() {
  const { state, dispatch } = useWorkout();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [builder, setBuilder] = useState<{ routine: Routine | null; folderId: string } | null>(null);
  const [folderDialog, setFolderDialog] = useState<{ folder: Folder | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const names = useMemo(() => new Map(state.exercises.map((e) => [e.id, e.name])), [state.exercises]);
  const firstFolderId = state.folders[0]?.id ?? DEFAULT_FOLDER_ID;
  const hasLoggedSets = state.active.exercises.some((e) => e.sets.some((s) => s.completed));

  const guardActive = (label: string, go: () => void) => {
    if (!hasLoggedSets) { go(); return; }
    setConfirm({ title: "Replace current workout?", message: "Your active workout has logged sets. Starting a new workout discards them.", label, danger: true, run: go });
  };
  const startRoutine = (r: Routine) => guardActive("Start routine", () => { dispatch({ type: "startRoutine", routine: r, at: Date.now() }); navigate({ to: "/" }); });
  const startEmpty = () => guardActive("Start empty workout", () => { dispatch({ type: "startEmpty", at: Date.now() }); navigate({ to: "/" }); });
  const toggle = (id: string) => setCollapsed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const routinesIn = (f: Folder) => state.routines.filter((r) => r.folderId === f.id || (f.id === DEFAULT_FOLDER_ID && !state.folders.some((x) => x.id === r.folderId)));

  return (
    <div className="px-4 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Routines</h1>
        <button type="button" onClick={() => setFolderDialog({ folder: null })} className="flex items-center gap-1.5 rounded-xl bg-muted px-3 py-2 text-sm font-semibold"><FolderPlus className="size-4" />New Folder</button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setBuilder({ routine: null, folderId: firstFolderId })} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-primary-foreground shadow-[var(--shadow-primary)]"><Plus className="size-5" />New Routine</button>
        <button type="button" onClick={startEmpty} className="h-12 rounded-2xl bg-muted font-semibold">Start Empty Workout</button>
      </div>

      <div className="mt-5 space-y-4">
        {state.folders.map((f) => {
          const list = routinesIn(f);
          const isCollapsed = collapsed.has(f.id);
          return (
            <section key={f.id} className="rounded-2xl border border-border">
              <div className="flex items-center gap-1 pr-1">
                <button type="button" aria-expanded={!isCollapsed} onClick={() => toggle(f.id)} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-3 text-left">
                  {isCollapsed ? <ChevronRight className="size-5 shrink-0 text-muted-foreground" /> : <ChevronDown className="size-5 shrink-0 text-muted-foreground" />}
                  <span className="truncate font-bold">{f.name}</span>
                  <span className="text-sm text-muted-foreground">({list.length})</span>
                </button>
                <Menu label={`Options for folder ${f.name}`} items={[
                  { label: "Add routine", onClick: () => setBuilder({ routine: null, folderId: f.id }) },
                  { label: "Rename folder", onClick: () => setFolderDialog({ folder: f }) },
                  { label: "Delete folder", danger: true, hidden: f.id === DEFAULT_FOLDER_ID,
                    onClick: () => setConfirm({ title: `Delete “${f.name}”?`, message: "Routines in this folder move to My Routines. They are not deleted.", label: "Delete folder", danger: true, run: () => dispatch({ type: "deleteFolder", id: f.id }) }) },
                ]} />
              </div>
              {!isCollapsed && (
                <ul className="space-y-3 px-3 pb-3">
                  {list.length === 0 && <li className="rounded-xl bg-muted px-4 py-5 text-center text-sm text-muted-foreground">No routines in this folder. Tap New Routine to add one.</li>}
                  {list.map((r) => (
                    <li key={r.id} className="rounded-2xl bg-card p-4">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-lg font-bold">{r.name}</h2>
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{r.exercises.map((e) => names.get(e.exerciseId) ?? "Unknown").join(", ")}</p>
                        </div>
                        <Menu label={`Options for ${r.name}`} items={[
                          { label: "Edit routine", onClick: () => setBuilder({ routine: r, folderId: r.folderId }) },
                          { label: "Delete routine", danger: true,
                            onClick: () => setConfirm({ title: `Delete “${r.name}”?`, message: "This routine will be removed. Your workout history stays.", label: "Delete routine", danger: true, run: () => dispatch({ type: "deleteRoutine", id: r.id }) }) },
                        ]} />
                      </div>
                      <button type="button" onClick={() => startRoutine(r)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 font-bold text-primary-foreground"><Play className="size-4" />Start Routine</button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {builder && <RoutineBuilder routine={builder.routine} folderId={builder.folderId} onClose={() => setBuilder(null)} />}
      {folderDialog && (
        <NameDialog title={folderDialog.folder ? "Rename folder" : "New folder"} initial={folderDialog.folder?.name ?? ""} onClose={() => setFolderDialog(null)}
          onSave={(name) => { dispatch({ type: "saveFolder", folder: { id: folderDialog.folder?.id ?? newId("f"), name } }); setFolderDialog(null); }} />
      )}
      {confirm && <ConfirmDialog c={confirm} onClose={() => setConfirm(null)} />}
    </div>
  );
}
