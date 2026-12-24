import { createContext } from "react"
import type { NodeRunState } from "@/lib/builder/run-state"

interface ShownRun {
  nodeStates?: Map<string, NodeRunState>
  /** The line into the step that works now. */
  activeConnectionId?: string
}

/** Not a part of the nodes, so an update of the run does not write the nodes of the canvas again. */
export const ShownRunContext = createContext<ShownRun>({})
