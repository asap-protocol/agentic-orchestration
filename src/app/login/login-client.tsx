"use client"

import dynamic from "next/dynamic"
import { Suspense } from "react"
import { LoginFormWithParams } from "@/components/auth/login-form-with-params"

const CanvasBg = dynamic(
  () => import("@/components/ui/canvas-bg").then((m) => ({ default: m.CanvasBg })),
  { ssr: false },
)

export function LoginClient() {
  return (
    <div className="bg-background relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <Suspense fallback={null}>
        <CanvasBg />
      </Suspense>
      <div className="relative z-10 w-full max-w-md">
        <LoginFormWithParams />
      </div>
    </div>
  )
}
