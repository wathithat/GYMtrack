import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** Shared, deliberately motion-free modal/drawer with focus trapping and Escape dismissal. */
export function ExerciseOverlay({ title, onClose, children, drawer = false, wide = false }: {
  title: string; onClose: () => void; children: ReactNode; drawer?: boolean; wide?: boolean;
}) {
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/35" />
      <Dialog.Content aria-describedby={undefined} className={`fixed z-50 flex flex-col overflow-hidden border-border bg-background shadow-xl [&_*]:animate-none [&_*]:transition-none ${drawer
        ? 'inset-y-0 right-0 w-full max-w-lg border-l'
        : `left-1/2 top-1/2 max-h-[92dvh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border ${wide ? 'max-w-xl' : 'max-w-lg'}`}`}>
        <Dialog.Title className="sr-only">{title}</Dialog.Title>
        <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label={`Close ${title}`} className="absolute right-3 top-3 z-10"><X /></Button></Dialog.Close>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
