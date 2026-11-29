import { History, Plus, Timer, Trophy, Weight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { exerciseHistory, exerciseRecords } from '@/lib/exercise-logic';
import { fmtDuration } from '@/lib/workout-logic';
import { useWorkout } from '@/lib/workout-store';
import type { Exercise } from '@/lib/workout-types';
import { EquipmentBadge } from './EquipmentBadge';
import { ExerciseOverlay } from './ExerciseOverlay';

const number = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });
const date = (iso: string) => new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
export function ExerciseDetail({ exercise, onClose, onAdd, selected = false }: { exercise: Exercise; onClose: () => void; onAdd: () => void; selected?: boolean }) {
  const { state } = useWorkout();
  const history = exerciseHistory(state.history, exercise.id);
  const records = exerciseRecords(state.history, exercise.id);
  return <ExerciseOverlay title={exercise.name} onClose={onClose} drawer>
    <header className="border-b border-border px-5 pb-5 pt-6 pr-14">
      <EquipmentBadge equipment={exercise.equipment} large />
      <h2 className="mt-4 break-words text-2xl font-bold">{exercise.name}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{exercise.equipment} · {exercise.muscleGroup}{exercise.custom ? ' · Custom' : ''}</p>
    </header>
    <Tabs defaultValue="about" className="flex min-h-0 flex-1 flex-col">
      <TabsList className="mx-5 mt-4 grid shrink-0 grid-cols-3 rounded-md">
        <TabsTrigger value="about" className="data-[state=active]:text-primary">About</TabsTrigger><TabsTrigger value="history" className="data-[state=active]:text-primary">History</TabsTrigger><TabsTrigger value="records" className="data-[state=active]:text-primary">Records</TabsTrigger>
      </TabsList>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <TabsContent value="about" className="m-0">
          <h3 className="text-sm font-bold">Primary Muscle</h3><span className="mt-2 inline-block rounded-md bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">{exercise.muscle}</span>
          <h3 className="mt-5 text-sm font-bold">Secondary Muscles</h3><div className="mt-2 flex flex-wrap gap-2">{exercise.secondaryMuscles.length ? exercise.secondaryMuscles.map(m => <span key={m} className="rounded-md border border-border bg-muted px-3 py-1.5 text-sm">{m}</span>) : <p className="text-sm text-muted-foreground">None specified</p>}</div>
          <div className="mt-5 flex items-center gap-2 border-y border-border py-4 text-sm"><Timer className="size-4 text-primary" /><span className="flex-1 font-semibold">Default Rest</span><span className="font-semibold tabular-nums">{fmtDuration(exercise.defaultRestSeconds)}</span></div>
          <h3 className="mt-5 font-bold">Instructions</h3>
          {exercise.instructions.length ? <ol className="mt-3 space-y-4">{exercise.instructions.map((step, i) => <li key={step} className="flex gap-3 text-sm leading-relaxed"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-xs font-bold text-muted-foreground">{i + 1}</span><span>{step}</span></li>)}</ol> : <p className="mt-3 text-sm text-muted-foreground">No instructions added.</p>}
        </TabsContent>
        <TabsContent value="history" className="m-0">
          <p className="mb-4 text-sm text-muted-foreground">{history.length} {history.length === 1 ? 'session' : 'sessions'}</p>
          {history.length ? <div className="space-y-6">{history.map(session => <section key={session.id} className="border-b border-border pb-5">
            <div className="flex flex-wrap justify-between gap-1"><h3 className="font-bold">{session.title}</h3><span className="text-sm text-muted-foreground">{date(session.date)}</span></div>
            <div className="mt-3 grid grid-cols-[3rem_1fr_1fr_1fr] gap-2 text-xs font-semibold uppercase text-muted-foreground"><span>Set</span><span>kg</span><span>Reps</span><span>Total</span></div>
            {session.sets.map((set, i) => <div key={i} className="mt-2 grid grid-cols-[3rem_1fr_1fr_1fr] gap-2 text-sm tabular-nums"><span className="text-muted-foreground">{set.type === 'normal' ? i + 1 : set.type === 'warmup' ? 'W' : set.type === 'drop' ? 'D' : 'F'}</span><span>{number(set.weight)}</span><span>{set.reps}</span><span className="font-semibold">{number(set.weight * set.reps)}</span></div>)}
          </section>)}</div> : <div className="py-12 text-center"><History className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No sessions yet</h3><p className="mt-1 text-sm text-muted-foreground">No completed sets for this exercise.</p></div>}
        </TabsContent>
        <TabsContent value="records" className="m-0">
          {records ? <><dl className="divide-y divide-border">
            {[{ label: 'Heaviest Weight', value: records.heaviestWeight, Icon: Weight }, { label: 'Best 1RM', value: records.best1RM, Icon: Trophy }, { label: 'Best Set Volume', value: records.bestSetVolume, Icon: Trophy }].map(({ label, value, Icon }) => <div key={label} className="flex items-center gap-3 py-5"><span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><Icon className="size-5" /></span><div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{number(value)} <span className="text-sm font-medium text-muted-foreground">kg</span></dd></div></div>)}
          </dl><p className="mt-3 text-xs text-muted-foreground">1RM estimated with the Epley formula. Set volume = kg × reps.</p></> : <div className="py-12 text-center"><Trophy className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No records yet</h3><p className="mt-1 text-sm text-muted-foreground">No completed sets for this exercise.</p></div>}
        </TabsContent>
      </div>
    </Tabs>
    <footer className="shrink-0 border-t border-border p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><Button className="h-11 w-full" disabled={selected} onClick={onAdd}><Plus />{selected ? 'Selected' : 'Add to Workout'}</Button></footer>
  </ExerciseOverlay>;
}
