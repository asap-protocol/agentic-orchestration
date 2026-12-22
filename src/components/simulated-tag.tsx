import { cn } from "@/lib/utils"

/** Marks a step that does no real work yet. See SIMULATED_STEPS. */
export function SimulatedTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] leading-none font-medium text-amber-700 dark:text-amber-300",
        className,
      )}
      title="A run goes through this step without doing the work"
    >
      Simulated
    </span>
  )
}
