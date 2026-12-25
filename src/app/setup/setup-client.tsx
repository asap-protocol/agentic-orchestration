"use client"

import { type ReactNode, useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import { CheckCircle2, CircleAlert, Loader2, XCircle } from "lucide-react"
import { PageFrame } from "@/components/page-frame"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { fetchJson } from "@/lib/fetch-json"
import { SETUP_VARIABLES } from "@/lib/setup-variables"

interface TestResult {
  success: boolean
  message: string
  details?: { tablesFound?: string[]; tablesMissing?: string[] }
}

const SCRIPTS_URL = "https://github.com/asap-protocol/agentic-orchestration/blob/main/scripts"
const SCRIPTS = [
  "001_create_schema.sql",
  "002_create_rls_policies.sql",
  "003_seed_data.sql",
  "004_create_functions.sql",
  "005_enable_realtime.sql",
]

export function SetupClient() {
  const { data: environment, error: environmentError } = useSWR<{ missing: string[] }, Error>(
    "/api/setup/check-env",
    fetchJson,
  )
  const missing = environment?.missing
  // The test can use the values of the server, so the user does not have to type them.
  const canUseServerValues =
    missing !== undefined && !missing.some((name) => name.startsWith("NEXT_PUBLIC_SUPABASE_"))

  return (
    <PageFrame
      title="Setup"
      description="Connect the app to a Supabase database, which keeps your work"
    >
      <ol className="max-w-3xl space-y-8">
        <Step title="1. Create a project">
          <p>
            Create one in the{" "}
            <ExternalLink href="https://supabase.com/dashboard">Supabase dashboard</ExternalLink>.
          </p>
        </Step>

        <Step title="2. Create the tables">
          <p>
            In the SQL Editor of the project, run these files of the repository one by one, in this
            order:
          </p>
          <ul className="space-y-1">
            {SCRIPTS.map((file) => (
              <li
                key={file}
                className="pointer-coarse:*:inline-flex pointer-coarse:*:min-h-11 pointer-coarse:*:items-center"
              >
                <ExternalLink href={`${SCRIPTS_URL}/${file}`}>
                  <span className="font-mono text-xs">scripts/{file}</span>
                </ExternalLink>
              </li>
            ))}
          </ul>
        </Step>

        <Step title="3. Set the variables">
          <p>
            Copy the values from the project settings of Supabase. On your computer, write them in{" "}
            <code className="text-foreground font-mono text-xs">.env.local</code>. On Vercel, add
            them under Settings, Environment Variables. Then start or deploy the app again.
          </p>
          {environmentError && (
            <p className="text-destructive-text">
              Could not read which variables are set: {environmentError.message}
            </p>
          )}
          <ul className="divide-y rounded-lg border">
            {SETUP_VARIABLES.map(({ name, source }) => (
              <li key={name} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-foreground font-mono text-xs break-all">{name}</p>
                  <p>{source}</p>
                </div>
                {missing &&
                  (missing.includes(name) ? (
                    <Badge variant="destructive">
                      <XCircle />
                      Missing
                    </Badge>
                  ) : (
                    <Badge variant="success">
                      <CheckCircle2 />
                      Set
                    </Badge>
                  ))}
              </li>
            ))}
          </ul>
        </Step>

        <Step title="4. Test the connection">
          <ConnectionTest canUseServerValues={canUseServerValues} />
        </Step>
      </ol>
    </PageFrame>
  )
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="text-muted-foreground space-y-3 text-sm">
      <h2 className="text-foreground text-base font-semibold">{title}</h2>
      {children}
    </li>
  )
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-foreground underline underline-offset-4"
    >
      {children}
    </a>
  )
}

function ConnectionTest({ canUseServerValues }: { canUseServerValues: boolean }) {
  const [url, setUrl] = useState("")
  const [key, setKey] = useState("")
  const [isTesting, setIsTesting] = useState(false)
  const [result, setResult] = useState<TestResult | null>(null)

  const test = async () => {
    setIsTesting(true)
    setResult(null)
    try {
      // A failed test also has a body with the reason, so this is not a job for fetchJson.
      const response = await fetch("/api/setup/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, key }),
      })
      setResult(await response.json())
    } catch (error) {
      setResult({ success: false, message: `The test did not run: ${(error as Error).message}` })
    } finally {
      setIsTesting(false)
    }
  }

  const found = result?.details?.tablesFound ?? []
  const missing = result?.details?.tablesMissing ?? []
  return (
    <>
      {canUseServerValues ? (
        <p>The test uses the variables of the server.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="url">Project URL</Label>
            <Input
              id="url"
              placeholder="https://xxxxx.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="key">Anon key</Label>
            <Input
              id="key"
              type="password"
              placeholder="eyJ..."
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </div>
        </div>
      )}
      <Button onClick={test} disabled={isTesting || !(canUseServerValues || (url && key))}>
        {isTesting && <Loader2 className="animate-spin" />}
        {isTesting ? "Testing..." : "Test the connection"}
      </Button>

      {result && (
        <Alert variant={result.success ? "default" : "destructive"}>
          {result.success ? <CheckCircle2 className="text-success" /> : <CircleAlert />}
          <AlertTitle className="line-clamp-none">{result.message}</AlertTitle>
          <AlertDescription>
            {missing.length > 0 && <p>Missing: {missing.join(", ")}. Run the files of step 2.</p>}
            {found.length > 0 && <p>Found: {found.join(", ")}.</p>}
          </AlertDescription>
        </Alert>
      )}
      {result?.success && (
        <Button variant="outline" asChild>
          <Link href="/">Go to Home</Link>
        </Button>
      )}
    </>
  )
}
