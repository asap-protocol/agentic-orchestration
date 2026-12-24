import type { ReactNode } from "react"

interface PageFrameProps {
  title: string
  description: ReactNode
  /** The main action goes last. */
  actions?: ReactNode
  children: ReactNode
}

/** The title, the description and the actions are in the same place on every app page. */
export function PageFrame({ title, description, actions, children }: PageFrameProps) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl leading-snug font-bold tracking-tight wrap-anywhere">{title}</h1>
          <p className="text-muted-foreground mt-1">{description}</p>
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  )
}
