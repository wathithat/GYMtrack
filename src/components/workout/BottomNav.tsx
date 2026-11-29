import { Link } from "@tanstack/react-router";
import { BarChart3, ClipboardList, Dumbbell, Library } from "lucide-react";

const TABS = [
  { to: "/", label: "Workout", Icon: Dumbbell },
  { to: "/routines", label: "Routines", Icon: ClipboardList },
  { to: "/exercises", label: "Exercises", Icon: Library },
  { to: "/analytics", label: "Analytics", Icon: BarChart3 },
] as const;

export function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
      <div className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map(({ to, label, Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground data-[status=active]:text-primary">
            <Icon className="size-6" strokeWidth={2.2} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
