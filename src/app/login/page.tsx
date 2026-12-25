import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { LoginFormWithParams } from "@/components/auth/login-form-with-params"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage() {
  const session = await auth()
  if (session) redirect("/")

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-slow w-full max-w-md ease-out">
        <LoginFormWithParams />
      </div>
    </div>
  )
}
