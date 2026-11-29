import { useState } from "react";
import { Calculator, Check, Link2, Plus, Timer, Trash2, Unlink } from "lucide-react";
import { previousSets, REST_OPTIONS, setTotal } from "@/lib/workout-logic";
import { useWorkout } from "@/lib/workout-store";
import type { SetType, WorkoutExercise } from "@/lib/workout-types";
import { PlateCalculator } from "./PlateCalculator";

const TYPE_STYLE: Record<SetType, string> = { normal: "text-foreground", warmup: "text-warmup", drop: "text-drop", failure: "text-failure" };
const TYPE_LABEL: Record<SetType, string> = { normal: "Normal", warmup: "Warm-up", drop: "Drop Set", failure: "Failure" };
const TYPE_LETTER: Record<SetType, string> = { normal: "", warmup: "W", drop: "D", failure: "F" };

export function ExerciseCard({ ex, supersetColor, linkedToNext, hasNext }: { ex: WorkoutExercise; supersetColor: string | null; linkedToNext: boolean; hasNext: boolean }) {
  const { state, dispatch } = useWorkout();
  const [typeMenu, setTypeMenu] = useState<string | null>(null);
  const [calc, setCalc] = useState<number | null>(null);
  const info = state.exercises.find(e => e.id === ex.exerciseId);
  const prev = previousSets(state.history, ex.exerciseId);
  let normalNo = 0;

  const num = (v: string) => (v === "" ? null : Number(v));

  return (
    <section aria-label={info?.name} className="relative rounded-2xl bg-card p-3 sm:p-4" style={supersetColor ? { boxShadow: `inset 6px 0 0 ${supersetColor}` } : undefined}>
      {supersetColor && <p className="mb-1 pl-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: supersetColor }}>Superset</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pl-1">
        <h2 className="truncate text-base font-bold text-primary">{info?.name ?? ex.exerciseId}</h2>
        <div className="flex shrink-0 items-center gap-1">
          {hasNext && (
            <button aria-label={linkedToNext ? "Remove superset with next" : "Superset with next"} onClick={() => dispatch({ type: "toggleSuperset", exId: ex.id })}
              className="rounded-lg p-2 text-muted-foreground hover:bg-background">{linkedToNext ? <Unlink className="size-4" /> : <Link2 className="size-4" />}</button>
          )}
          <button aria-label="Remove exercise" onClick={() => dispatch({ type: "removeExercise", exId: ex.id })} className="rounded-lg p-2 text-muted-foreground hover:bg-background"><Trash2 className="size-4" /></button>
        </div>
      </div>
      <input aria-label="Notes" placeholder="Add notes (e.g. seat height)" value={ex.notes}
        onChange={(e) => dispatch({ type: "patchExercise", exId: ex.id, patch: { notes: e.target.value } })}
        className="mt-1 w-full rounded-lg bg-transparent px-1 py-1 text-sm outline-hidden placeholder:text-muted-foreground focus:bg-background" />
      <label className="mt-1 flex items-center gap-1.5 px-1 text-sm font-medium text-primary">
        <Timer className="size-4" /> Rest:
        <select aria-label="Rest time" value={ex.restSeconds} onChange={(e) => dispatch({ type: "patchExercise", exId: ex.id, patch: { restSeconds: Number(e.target.value) } })}
          className="bg-transparent font-semibold outline-hidden">
          {[...new Set([...REST_OPTIONS, ex.restSeconds])].sort((a, b) => a - b).map((r) => <option key={r} value={r}>{r >= 60 ? `${Math.floor(r / 60)}min${r % 60 ? ` ${r % 60}s` : ""}` : `${r}s`}</option>)}
        </select>
      </label>

      <div className="mt-2 grid grid-cols-[2.25rem_minmax(0,1fr)_3.75rem_3.25rem_3.25rem_2.5rem] items-center gap-1.5 px-1 text-[11px] font-semibold uppercase text-muted-foreground">
        <span className="text-center">Set</span><span>Previous</span><span className="text-center">kg</span><span className="text-center">Reps</span><span className="text-center">Total</span><span className="text-center">✓</span>
      </div>
      <ul className="mt-1 space-y-1">
        {ex.sets.map((s, i) => {
          if (s.type === "normal") normalNo++;
          const label = s.type === "normal" ? String(normalNo) : TYPE_LETTER[s.type];
          const p = prev[i];
          const total = setTotal(s);
          const inputCls = "h-9 w-full rounded-lg text-center text-sm font-semibold outline-hidden focus:ring-2 focus:ring-primary disabled:opacity-100 " + (s.completed ? "bg-transparent" : "bg-background");
          return (
            <li key={s.id} data-completed={s.completed} className={`relative grid grid-cols-[2.25rem_minmax(0,1fr)_3.75rem_3.25rem_3.25rem_2.5rem] items-center gap-1.5 rounded-lg px-1 py-1 transition-colors ${s.completed ? "bg-primary/15" : ""}`}>
              <button aria-label={`Set ${i + 1} type`} onClick={() => setTypeMenu(typeMenu === s.id ? null : s.id)} className={`h-9 rounded-lg text-sm font-bold ${TYPE_STYLE[s.type]} ${s.completed ? "" : "bg-background"}`}>{label}</button>
              <button className="truncate text-left text-sm text-muted-foreground" disabled={!p || s.completed} title="Use previous"
                onClick={() => p && dispatch({ type: "patchSet", exId: ex.id, setId: s.id, patch: { weight: p.weight, reps: p.reps } })}>
                {p ? `${p.weight}kg x ${p.reps}` : "—"}
              </button>
              <div className="relative">
                <input aria-label={`Set ${i + 1} weight`} type="number" inputMode="decimal" placeholder={p ? String(p.weight) : "0"} disabled={s.completed}
                  value={s.weight ?? ""} onChange={(e) => dispatch({ type: "patchSet", exId: ex.id, setId: s.id, patch: { weight: num(e.target.value) } })} className={inputCls} />
              </div>
              <input aria-label={`Set ${i + 1} reps`} type="number" inputMode="numeric" placeholder={p ? String(p.reps) : "0"} disabled={s.completed}
                value={s.reps ?? ""} onChange={(e) => dispatch({ type: "patchSet", exId: ex.id, setId: s.id, patch: { reps: num(e.target.value) } })} className={inputCls} />
              <span aria-label={`Set ${i + 1} total`} className="grid h-9 place-items-center text-sm font-semibold tabular-nums text-foreground">{total || "–"}</span>
              <button aria-label={`Complete set ${i + 1}`} aria-pressed={s.completed}
                onClick={() => {
                  if (!s.completed && (s.weight == null || s.reps == null) && p)
                    dispatch({ type: "patchSet", exId: ex.id, setId: s.id, patch: { weight: s.weight ?? p.weight, reps: s.reps ?? p.reps } });
                  dispatch({ type: "toggleComplete", exId: ex.id, setId: s.id, now: Date.now() });
                }}
                className={`grid h-9 place-items-center rounded-lg ${s.completed ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}>
                <Check className="size-5" strokeWidth={3} />
              </button>

              {typeMenu === s.id && (
                <div role="menu" className="absolute left-0 top-11 z-20 w-48 rounded-xl border border-border bg-background p-1 shadow-lg">
                  {(Object.keys(TYPE_LABEL) as SetType[]).map((t) => (
                    <button key={t} role="menuitem" onClick={() => { dispatch({ type: "patchSet", exId: ex.id, setId: s.id, patch: { type: t } }); setTypeMenu(null); }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted">
                      <span className={`w-4 font-bold ${TYPE_STYLE[t]}`}>{TYPE_LETTER[t] || "1"}</span>{TYPE_LABEL[t]}
                    </button>
                  ))}
                  <button role="menuitem" onClick={() => { dispatch({ type: "removeSet", exId: ex.id, setId: s.id }); setTypeMenu(null); }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-failure hover:bg-muted"><Trash2 className="size-4" />Remove set</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex gap-2">
        <button onClick={() => dispatch({ type: "addSet", exId: ex.id })} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-background py-2 text-sm font-semibold"><Plus className="size-4" />Add Set</button>
        <button aria-label="Plate calculator" onClick={() => setCalc([...ex.sets].reverse().find((x) => x.weight)?.weight ?? prev[0]?.weight ?? 60)} className="grid w-11 place-items-center rounded-lg bg-background text-primary"><Calculator className="size-4" /></button>
      </div>
      {calc !== null && <PlateCalculator initial={calc} onClose={() => setCalc(null)} />}
    </section>
  );
}
