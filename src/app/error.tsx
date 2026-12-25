"use client"

import { useEffect } from "react"
import { ErrorState } from "@/components/ui/error-state"

export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <ErrorState
      isPage
      title="This page stopped working"
      error={new Error("Try again, or open another page from the menu.")}
      onRetry={reset}
    />
  )
}
