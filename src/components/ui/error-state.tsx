"use client"

import Link from "next/link"
import { CircleAlert } from "lucide-react"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { RequestError } from "@/lib/fetch-json"

interface ErrorStateProps {
  /** What failed, for example "Could not load your agents". */
  title: string
  error: Error
  onRetry: () => void
}

/** Takes the place of the content that could not load. Without a session it asks to sign in. */
export function ErrorState({ title, error, onRetry }: ErrorStateProps) {
  const signedOut = error instanceof RequestError && error.status === 401
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleAlert className="text-destructive-text h-5 w-5" />
        </EmptyMedia>
        <EmptyTitle>
          <h2 className="text-lg font-semibold">{signedOut ? "You are signed out" : title}</h2>
        </EmptyTitle>
        <EmptyDescription>{signedOut ? "Sign in to continue." : error.message}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {signedOut ? (
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
        ) : (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </EmptyContent>
    </Empty>
  )
}
