import { auth } from "@/auth"
import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { assertPublicUrl } from "@/lib/public-url"

const bodySchema = z.object({ url: z.string().optional(), key: z.string().optional() })

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { body, error: bodyError } = await parseBody(request, bodySchema)
  if (bodyError) return bodyError
  const { url, key } = body
  if (url) {
    try {
      if (!URL.canParse(url)) throw new Error(`Expected https://xxxxx.supabase.co, got ${url}`)
      await assertPublicUrl(new URL(url))
    } catch (err) {
      return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 })
    }
  }

  try {
    const supabaseUrl = url || process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = key || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing Supabase URL or API key",
        },
        { status: 400 },
      )
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: { fetch: (input, init) => fetch(input, { ...init, redirect: "error" }) },
    })

    const requiredTables = [
      "profiles",
      "workspaces",
      "workspace_members",
      "agents",
      "workflows",
      "workflow_nodes",
      "workflow_connections",
      "workflow_executions",
      "execution_logs",
      "runs",
      "connectors",
      "connections",
      "mcp_servers",
    ]

    const tablesFound: string[] = []
    const tablesMissing: string[] = []

    for (const table of requiredTables) {
      const { error } = await supabase.from(table).select("count").limit(0)
      if (error) {
        tablesMissing.push(table)
      } else {
        tablesFound.push(table)
      }
    }

    const connectionValid = tablesFound.length > 0

    let authEnabled = false
    try {
      const { data: _data } = await supabase.auth.getSession()
      authEnabled = true
    } catch (_e) {
      authEnabled = false
    }

    const success = tablesMissing.length === 0 && connectionValid

    return NextResponse.json({
      success,
      message: success
        ? "All tables found! Database is fully configured."
        : tablesMissing.length === requiredTables.length
          ? "No tables found. Please run the SQL setup script."
          : `${tablesMissing.length} table(s) missing. Please run the complete SQL setup script.`,
      details: {
        tablesFound,
        tablesMissing,
        connectionValid,
        authEnabled,
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return NextResponse.json(
      {
        success: false,
        message: "Connection failed: " + message,
        details: {
          error: message,
          hint: "Check your Supabase URL and API key",
        },
      },
      { status: 500 },
    )
  }
}
