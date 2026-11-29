import { Check, ChevronRight, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EQUIPMENT_TYPES, MUSCLE_GROUPS } from '@/lib/exercise-library';
import { filterExercises } from '@/lib/exercise-logic';
import { useWorkout } from '@/lib/workout-store';
import type { Equipment, Exercise, MuscleGroup } from '@/lib/workout-types';
import { CreateExercise } from './CreateExercise';
import { EquipmentBadge } from './EquipmentBadge';
import { ExerciseDetail } from './ExerciseDetail';

export function ExerciseBrowser({ selection, onToggle, onAdd, modal = false }: {
  selection?: string[]; onToggle?: (id: string) => void; onAdd: (exercise: Exercise) => void; modal?: boolean;
}) {
  const { state } = useWorkout();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const [equipment, setEquipment] = useState<Equipment | ''>('');
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const list = useMemo(() => filterExercises(state.exercises, query, muscle, equipment), [state.exercises, query, muscle, equipment]);
  const filtered = Boolean(query || muscle || equipment);
  const reset = () => { setQuery(''); setMuscle(''); setEquipment(''); };
  return <div className={`flex min-h-0 flex-col [&_*]:transition-none ${modal ? 'flex-1' : ''}`}>
    <header className="shrink-0 border-b border-border bg-background px-4 pb-4 pt-5">
      <div className={`flex items-start justify-between gap-3 ${modal ? 'pr-10' : ''}`}>
        <div className="min-w-0"><h1 className={`${modal ? 'text-xl' : 'text-2xl'} font-extrabold`}>{modal ? 'Add Exercises' : 'Exercises'}</h1><p className="mt-1 text-sm text-muted-foreground">{state.exercises.length} exercises</p></div>
        <Button variant="outline" size="sm" className="mt-1 shrink-0" onClick={() => setCreating(true)}><Plus /><span className={modal ? 'hidden sm:inline' : ''}>Create Exercise</span><span className={modal ? 'sm:hidden' : 'hidden'}>Create</span></Button>
      </div>
      <label className="mt-5 flex h-11 items-center gap-2 rounded-md border border-border bg-muted px-3 focus-within:ring-2 focus-within:ring-ring"><Search className="size-4 shrink-0 text-muted-foreground" /><input aria-label="Search exercises" placeholder="Search exercises" value={query} onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />{query && <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0" aria-label="Clear search" onClick={() => setQuery('')}><X /></Button>}</label>
      <div className="mt-3 flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <select aria-label="Muscle Group" value={muscle} onChange={e => setMuscle(MUSCLE_GROUPS.find(m => m === e.target.value) ?? '')} className={`h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-sm outline-hidden focus:ring-2 focus:ring-ring ${muscle ? 'font-semibold text-primary' : 'text-foreground'}`}><option value="">All Muscles</option>{MUSCLE_GROUPS.map(m => <option key={m}>{m}</option>)}</select>
        <select aria-label="Equipment" value={equipment} onChange={e => setEquipment(EQUIPMENT_TYPES.find(x => x === e.target.value) ?? '')} className={`h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-sm outline-hidden focus:ring-2 focus:ring-ring ${equipment ? 'font-semibold text-primary' : 'text-foreground'}`}><option value="">All Equipment</option>{EQUIPMENT_TYPES.map(e => <option key={e}>{e}</option>)}</select>
      </div>
    </header>
    <div className={`px-4 ${modal ? 'min-h-0 flex-1 overflow-y-auto' : ''}`}>
      <div className="flex min-h-11 items-center justify-between gap-2"><p role="status" className="text-xs font-semibold text-muted-foreground">{list.length} {filtered ? 'results' : 'exercises'}{selection?.length ? ` · ${selection.length} selected` : ''}</p>{filtered && <Button size="sm" variant="link" onClick={reset} className="h-8 px-0 text-xs">Reset filters</Button>}</div>
      {list.length ? <ul className="divide-y divide-border pb-3">{list.map(exercise => <li key={exercise.id} className="flex items-center gap-1 py-1">
        <Button variant="ghost" onClick={() => setDetail(exercise)} className="h-auto min-h-24 min-w-0 flex-1 justify-start gap-3 rounded-md px-1 py-3 text-left whitespace-normal">
          <EquipmentBadge equipment={exercise.equipment} />
          <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold leading-5">{exercise.name}</span><span className="mt-0.5 block text-xs font-normal text-muted-foreground">{exercise.equipment}{exercise.custom ? ' · Custom' : ''}</span>
            <span className="mt-2 flex flex-wrap gap-1"><span title="Primary Muscle" className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">{exercise.muscle}</span>{exercise.secondaryMuscles.map(m => <span key={m} title="Secondary Muscle" className="rounded border border-border px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">{m}</span>)}</span>
          </span>
          {!selection && <ChevronRight className="shrink-0 text-muted-foreground" />}
        </Button>
        {selection && onToggle && <Button variant={selection.includes(exercise.id) ? 'default' : 'outline'} size="icon" aria-label={`Select ${exercise.name}`} aria-pressed={selection.includes(exercise.id)} title={selection.includes(exercise.id) ? 'Deselect exercise' : 'Select exercise'} onClick={() => onToggle(exercise.id)} className="ml-1 shrink-0">{selection.includes(exercise.id) ? <Check /> : <Plus />}</Button>}
      </li>)}</ul> : <div className="py-14 text-center"><Search className="mx-auto size-8 text-muted-foreground" /><h2 className="mt-3 font-bold">No exercises found</h2><p className="mt-1 text-sm text-muted-foreground">Try another search or clear your filters.</p><Button variant="outline" className="mt-4" onClick={reset}>Clear filters</Button></div>}
    </div>
    {creating && <CreateExercise onClose={() => setCreating(false)} onCreated={exercise => { reset(); setQuery(exercise.name); }} />}
    {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} selected={Boolean(selection?.includes(detail.id))} onAdd={() => { onAdd(detail); setDetail(null); }} />}
  </div>;
}
