import { auth } from "@/auth"
import { builtInTools } from "@/lib/built-in-tools"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  return NextResponse.json(builtInTools)
}
