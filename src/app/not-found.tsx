import type { Metadata } from "next"
import { FileQuestion } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
  return (
    <EmptyState
      isPage
      icon={FileQuestion}
      title="This page does not exist"
      description="The address is wrong, or the page moved."
      actionLabel="Go to Home"
      actionHref="/"
    />
  )
}
