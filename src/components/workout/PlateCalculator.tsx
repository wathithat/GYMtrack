import { useState } from "react";
import { X } from "lucide-react";
import { BAR_WEIGHT, platesPerSide } from "@/lib/workout-logic";

const PLATE_SIZE: Record<number, string> = { 25: "h-36 w-5", 20: "h-32 w-5", 15: "h-28 w-4", 10: "h-24 w-4", 5: "h-18 w-3", 2.5: "h-14 w-2.5", 1.25: "h-11 w-2" };

export function PlateCalculator({ initial, onClose }: { initial: number; onClose: () => void }) {
  const [weight, setWeight] = useState(initial ? String(initial) : "");
  const total = Number(weight) || 0;
  const { plates, remainder } = platesPerSide(total);
  const loaded = BAR_WEIGHT + plates.reduce((a, b) => a + b, 0) * 2;

  return (
    <div role="dialog" aria-modal="true" aria-label="Plate calculator" className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-background p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Plate Calculator</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-full p-2 hover:bg-muted"><X className="size-5" /></button>
        </div>
        <label className="mt-4 block text-sm font-medium text-muted-foreground">
          Target weight (kg)
          <input type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)}
            className="mt-1 w-full rounded-xl bg-muted px-4 py-3 text-2xl font-bold text-foreground outline-hidden focus:ring-2 focus:ring-primary" />
        </label>

        <div className="mt-6 flex h-40 items-center justify-center" aria-label="Barbell diagram">
          <div className="h-3 w-10 rounded-l bg-bar" />
          <div className="h-6 w-2 bg-bar" />
          <div className="flex flex-row-reverse items-center gap-0.5">
            {plates.map((p, i) => (
              <div key={i} title={`${p}kg`} className={`${PLATE_SIZE[p] ?? ""} rounded-sm ${p >= 20 ? "bg-primary" : "bg-foreground"}`} />
            ))}
          </div>
          <div className="h-3 flex-1 max-w-24 bg-bar" />
        </div>
        <p className="text-center text-xs text-muted-foreground">20kg barbell · plates shown for one side</p>

        <div className="mt-4 rounded-2xl bg-card p-4">
          <p className="text-sm font-semibold">Per side</p>
          {plates.length ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {Object.entries(plates.reduce<Record<string, number>>((m, p) => ({ ...m, [p]: (m[p] ?? 0) + 1 }), {}))
                .sort((a, b) => Number(b[0]) - Number(a[0]))
                .map(([p, n]) => <li key={p} className="rounded-full bg-background px-3 py-1 text-sm font-bold">{n} × {p}kg</li>)}
            </ul>
          ) : <p className="mt-1 text-sm text-muted-foreground">{total > 0 && total <= BAR_WEIGHT ? "Empty bar" : "Enter a weight"}</p>}
          <p className="mt-3 text-sm text-muted-foreground">Loaded: <span className="font-bold text-foreground">{loaded}kg</span>
            {remainder > 0 && <span className="text-failure"> · {remainder}kg can't be made with plates</span>}</p>
        </div>
      </div>
    </div>
  );
}
