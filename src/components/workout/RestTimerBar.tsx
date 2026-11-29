import { useEffect } from "react";
import { useNow, useWorkout } from "@/lib/workout-store";
import { fmtDuration } from "@/lib/workout-logic";

export function RestTimerBar() {
  const { state, dispatch } = useWorkout();
  const now = useNow(250);
  const rest = state.rest;
  const left = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;
  useEffect(() => { if (rest && now && left === 0) dispatch({ type: "restSkip" }); }, [rest, now, left, dispatch]);
  if (!rest) return null;
  const pct = Math.min(100, (left / rest.total) * 100);
  return (
    <div role="timer" aria-label="Rest timer" className="fixed inset-x-0 bottom-[68px] z-30 px-3">
      <div className="mx-auto max-w-xl overflow-hidden rounded-2xl bg-foreground text-background shadow-lg">
        <div className="h-1 bg-primary transition-[width]" style={{ width: `${pct}%` }} />
        <div className="flex items-center gap-2 px-3 py-2.5">
          <button onClick={() => dispatch({ type: "restAdjust", delta: -15 })} className="rounded-lg bg-background/15 px-3 py-2 text-sm font-bold">−15s</button>
          <div className="flex-1 text-center">
            <p className="text-xs uppercase tracking-wider opacity-70">Rest</p>
            <p className="text-2xl font-bold tabular-nums">{fmtDuration(left)}</p>
          </div>
          <button onClick={() => dispatch({ type: "restAdjust", delta: 15 })} className="rounded-lg bg-background/15 px-3 py-2 text-sm font-bold">+15s</button>
          <button onClick={() => dispatch({ type: "restSkip" })} className="rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground">Skip</button>
        </div>
      </div>
    </div>
  );
}
