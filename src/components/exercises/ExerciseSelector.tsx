import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkout } from '@/lib/workout-store';
import { ExerciseOverlay } from './ExerciseOverlay';
import { ExerciseBrowser } from './ExerciseBrowser';

export function ExerciseSelector({ onClose }: { onClose: () => void }) {
  const { dispatch } = useWorkout();
  const [selection, setSelection] = useState<string[]>([]);
  const toggle = (id: string) => setSelection(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  return <ExerciseOverlay title="Add Exercises" onClose={onClose} wide>
    <div className="flex h-[82dvh] min-h-0 flex-col">
      <ExerciseBrowser modal selection={selection} onToggle={toggle} onAdd={exercise => { setSelection(current => current.includes(exercise.id) ? current : [...current, exercise.id]); }} />
      <footer className="shrink-0 border-t border-border bg-background p-4"><Button disabled={!selection.length} className="h-11 w-full" onClick={() => { for (const exerciseId of selection) dispatch({ type: 'addExercise', exerciseId }); onClose(); }}><Plus />Add {selection.length || ''} {selection.length === 1 ? 'Exercise' : 'Exercises'}</Button></footer>
    </div>
  </ExerciseOverlay>;
}
