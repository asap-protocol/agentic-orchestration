import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { Home } from "@/components/home"

export default async function HomePage() {
  const session = await auth()
  if (!session) redirect("/login")

  return <Home />
}
