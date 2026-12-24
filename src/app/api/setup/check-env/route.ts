import { auth } from "@/auth"
import { NextResponse } from "next/server"
import { SETUP_VARIABLES } from "@/lib/setup-variables"

/** The names of the variables that have no value. Never the values. */
export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const missing = SETUP_VARIABLES.map(({ name }) => name).filter((name) => !process.env[name])
  return NextResponse.json({ missing })
}
