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
  /** It is all that the page has, so its title is the title of the page. */
  isPage?: boolean
}

/** Takes the place of the content that could not load. Without a session it asks to sign in. */
export function ErrorState({ title, error, onRetry, isPage }: ErrorStateProps) {
  const Heading = isPage ? "h1" : "h2"
  const signedOut = error instanceof RequestError && error.status === 401
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleAlert className="text-destructive-text h-5 w-5" />
        </EmptyMedia>
        <EmptyTitle>
          <Heading className="text-lg font-semibold">
            {signedOut ? "You are signed out" : title}
          </Heading>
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
