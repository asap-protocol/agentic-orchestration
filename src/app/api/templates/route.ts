import { NextResponse, type NextRequest } from "next/server"
import { auth } from "@/auth"
import { workflowTemplates, searchTemplates } from "@/lib/workflow-templates"

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get("q")

  if (query) {
    return NextResponse.json(searchTemplates(query))
  }

  return NextResponse.json(workflowTemplates)
}
