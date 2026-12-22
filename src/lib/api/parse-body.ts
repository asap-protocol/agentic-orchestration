import { NextResponse } from "next/server"
import type { z } from "zod"

type BodyResult<T> = { body: T; error?: never } | { body?: never; error: NextResponse }

/** Reads and validates a JSON body. The 400 answer names the wrong field and what it expects. */
export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<BodyResult<T>> {
  const parsed = schema.safeParse(await request.json().catch(() => undefined))
  if (parsed.success) return { body: parsed.data }

  const issue = parsed.error.issues[0]!
  const field = issue.path.join(".") || "body"
  return {
    error: NextResponse.json({ error: `Invalid ${field}: ${issue.message}` }, { status: 400 }),
  }
}
