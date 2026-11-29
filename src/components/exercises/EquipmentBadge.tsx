import { Cable, Cog, Dumbbell, PersonStanding } from 'lucide-react';
import type { Equipment } from '@/lib/workout-types';

export function EquipmentBadge({ equipment, large = false }: { equipment: Equipment; large?: boolean }) {
  const Icon = equipment === 'Cable' ? Cable : equipment === 'Machine' ? Cog : equipment === 'Bodyweight' ? PersonStanding : Dumbbell;
  return <span title={equipment} className={`grid shrink-0 place-items-center rounded-md border border-border bg-muted text-foreground ${large ? 'size-16' : 'size-11'}`}>
    <Icon aria-hidden="true" className={large ? 'size-8' : 'size-5'} strokeWidth={1.5} />
  </span>;
}
