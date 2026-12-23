import type { ComponentProps } from "react"
import {
  CheckCircle2,
  CircleDashed,
  FlaskConical,
  Loader2,
  type LucideIcon,
  Pause,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { WorkflowExecution } from "@/lib/workflow-types"

type Status = WorkflowExecution["status"] | "connected" | "disconnected" | "simulated"

const STATUSES: Record<
  Status,
  { label: string; icon: LucideIcon; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  running: { label: "Running", icon: Loader2, variant: "info" },
  completed: { label: "Completed", icon: CheckCircle2, variant: "success" },
  failed: { label: "Failed", icon: XCircle, variant: "destructive" },
  paused: { label: "Paused", icon: Pause, variant: "warning" },
  connected: { label: "Connected", icon: CheckCircle2, variant: "success" },
  disconnected: { label: "Not connected", icon: CircleDashed, variant: "secondary" },
  simulated: { label: "Simulated", icon: FlaskConical, variant: "warning" },
}

export function StatusBadge({ status }: { status: Status }) {
  const { label, icon: Icon, variant } = STATUSES[status]
  return (
    <Badge
      variant={variant}
      title={
        status === "simulated" ? "A run goes through this step without doing the work" : undefined
      }
    >
      <Icon className={status === "running" ? "animate-spin" : undefined} />
      {label}
    </Badge>
  )
}
