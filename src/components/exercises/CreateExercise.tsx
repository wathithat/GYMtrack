import { useState, type FormEvent } from 'react';
import { Plus, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EQUIPMENT_TYPES, MUSCLE_GROUPS, PRIMARY_MUSCLES } from '@/lib/exercise-library';
import { validateCustomExercise } from '@/lib/exercise-logic';
import { useWorkout } from '@/lib/workout-store';
import type { Equipment, Exercise } from '@/lib/workout-types';
import { ExerciseOverlay } from './ExerciseOverlay';

const fieldClass = 'mt-1.5 h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:ring-2 focus:ring-ring';
const allMuscles = MUSCLE_GROUPS.flatMap(group => PRIMARY_MUSCLES[group]);

export function CreateExercise({ onClose, onCreated }: { onClose: () => void; onCreated: (exercise: Exercise) => void }) {
  const { state, dispatch } = useWorkout();
  const [name, setName] = useState('');
  const [primary, setPrimary] = useState('Chest');
  const [secondary, setSecondary] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<Equipment>('Barbell');
  const [rest, setRest] = useState('90');
  const [error, setError] = useState<string | null>(null);
  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = validateCustomExercise(name, Number(rest), state.exercises);
    if (problem) { setError(problem); return; }
    const muscleGroup = MUSCLE_GROUPS.find(group => PRIMARY_MUSCLES[group].includes(primary));
    if (!muscleGroup) return;
    const exercise: Exercise = { id: `custom-${crypto.randomUUID()}`, name: name.trim(), muscle: primary, muscleGroup,
      secondaryMuscles: secondary.filter(m => m !== primary), equipment, defaultRestSeconds: Number(rest), instructions: [], custom: true };
    dispatch({ type: 'createExercise', exercise });
    onCreated(exercise);
    onClose();
  }
  return <ExerciseOverlay title="Create Exercise" onClose={onClose}>
    <div className="border-b border-border px-5 py-5 pr-14"><h2 className="text-xl font-bold">Create Exercise</h2><p className="mt-1 text-sm text-muted-foreground">Custom exercise</p></div>
    <form onSubmit={submit} className="overflow-y-auto px-5 pb-5">
      <label className="mt-5 block text-sm font-semibold">Name<input autoFocus required maxLength={100} aria-label="Exercise name" placeholder="e.g. Single Arm Chest Press" value={name} onChange={e => { setName(e.target.value); setError(null); }} className={fieldClass} /></label>
      <label className="mt-4 block text-sm font-semibold">Primary Muscle<select aria-label="Primary Muscle" value={primary} onChange={e => { setPrimary(e.target.value); setSecondary(s => s.filter(m => m !== e.target.value)); }} className={fieldClass}>
        {MUSCLE_GROUPS.map(group => <optgroup key={group} label={group}>{PRIMARY_MUSCLES[group].map(m => <option key={m}>{m}</option>)}</optgroup>)}
      </select></label>
      <fieldset className="mt-4"><legend className="text-sm font-semibold">Secondary Muscles <span className="font-normal text-muted-foreground">(optional)</span></legend>
        <div className="mt-2 grid max-h-36 grid-cols-2 gap-x-3 gap-y-2 overflow-y-auto rounded-md border border-border p-3">
          {allMuscles.filter(m => m !== primary && m !== 'Full Body').map(m => <label key={m} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={secondary.includes(m)} onChange={e => setSecondary(s => e.target.checked ? [...s, m] : s.filter(x => x !== m))} className="size-4 shrink-0 accent-primary" />{m}</label>)}
        </div>
      </fieldset>
      <label className="mt-4 block text-sm font-semibold">Equipment Type<select aria-label="Equipment Type" value={equipment} onChange={e => { const choice = EQUIPMENT_TYPES.find(x => x === e.target.value); if (choice) setEquipment(choice); }} className={fieldClass}>{EQUIPMENT_TYPES.map(e => <option key={e}>{e}</option>)}</select></label>
      <label className="mt-4 block text-sm font-semibold"><span className="flex items-center gap-1.5"><Timer className="size-4 text-muted-foreground" />Default Rest Timer <span className="font-normal text-muted-foreground">(seconds)</span></span><input aria-label="Default Rest Timer" type="number" min={15} max={600} step={1} required value={rest} onChange={e => setRest(e.target.value)} className={fieldClass} /></label>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-foreground">{error}</p>}
      <div className="mt-6 flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit"><Plus />Create Exercise</Button></div>
    </form>
  </ExerciseOverlay>;
}
