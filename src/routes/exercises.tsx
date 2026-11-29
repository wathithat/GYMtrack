import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ExerciseBrowser } from "@/components/exercises/ExerciseBrowser";
import { useWorkout } from "@/lib/workout-store";

export const Route = createFileRoute("/exercises")({
  head: () => ({
    meta: [
      { title: "Exercises · Liftlog" },
      { name: "description", content: "Explore 100+ gym exercises, create custom exercises, and review muscles, instructions, training history and personal records." },
      { property: "og:title", content: "Exercises · Liftlog" },
      { property: "og:description", content: "Explore 100+ gym exercises, create custom exercises, and review muscles, instructions, training history and personal records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExercisesPage,
});

function ExercisesPage() {
  const { dispatch } = useWorkout();
  const navigate = useNavigate();
  return <ExerciseBrowser onAdd={exercise => { dispatch({ type: "addExercise", exerciseId: exercise.id }); navigate({ to: "/" }); }} />;
}
