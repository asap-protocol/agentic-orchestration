import { type LucideIcon } from "lucide-react"
import Link from "next/link"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Button } from "@/components/ui/button"

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
  /** Requires client boundary. Use actionHref in Server Components. */
  onAction?: () => void
  /** It is all that the page has, so its title is the title of the page. */
  isPage?: boolean
}

function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  isPage,
}: EmptyStateProps) {
  const Heading = isPage ? "h1" : "h2"
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon className="text-muted-foreground h-5 w-5" />
        </EmptyMedia>
        <EmptyTitle>
          <Heading className="text-lg font-semibold">{title}</Heading>
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {actionLabel && (
        <EmptyContent>
          {actionHref ? (
            <Button asChild>
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          ) : (
            <Button onClick={onAction}>{actionLabel}</Button>
          )}
        </EmptyContent>
      )}
    </Empty>
  )
}

export { EmptyState }
