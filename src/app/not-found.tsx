import { FileQuestion } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"

export default function NotFound() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="This page does not exist"
      description="The address is wrong, or the page moved."
      actionLabel="Go to your agents"
      actionHref="/"
    />
  )
}
