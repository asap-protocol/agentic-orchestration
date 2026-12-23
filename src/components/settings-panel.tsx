"use client"

import { useState, useEffect } from "react"
import { Check } from "lucide-react"
import { useTheme } from "next-themes"
import { PageFrame } from "@/components/page-frame"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/** The colors are in globals.css. Indigo is the default, so nothing is stored for it. */
const ACCENTS = [
  { name: "indigo", label: "Indigo (default)" },
  { name: "blue", label: "Blue" },
  { name: "violet", label: "Violet" },
  { name: "emerald", label: "Emerald" },
]

export function SettingsPanel() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [accent, setAccent] = useState("indigo")

  useEffect(() => {
    // The script in layout.tsx puts the stored accent on <html> before the first paint.
    const stored = ACCENTS.find((a) => a.name === document.documentElement.dataset.accent)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setAccent(stored.name)
    setMounted(true)
  }, [])

  const chooseAccent = (name: string) => {
    setAccent(name)
    if (name === "indigo") document.documentElement.removeAttribute("data-accent")
    else document.documentElement.setAttribute("data-accent", name)
    try {
      if (name === "indigo") localStorage.removeItem("app-accent-color")
      else localStorage.setItem("app-accent-color", name)
    } catch (e) {
      console.error(`Could not save the accent color "${name}":`, e)
    }
  }

  return (
    <PageFrame title="Settings" description="Change how Agent Builder looks">
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle className="leading-snug">Appearance</CardTitle>
          <CardDescription>Saved in this browser</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="theme">Theme</Label>
            <Select value={mounted ? (theme ?? "dark") : "dark"} onValueChange={setTheme}>
              <SelectTrigger id="theme" className="max-w-md">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <p id="accent-color" className="text-sm font-medium">
              Accent color
            </p>
            <div role="group" aria-labelledby="accent-color" className="flex gap-2">
              {ACCENTS.map(({ name, label }) => (
                <Button
                  key={name}
                  size="icon"
                  data-accent={name}
                  onClick={() => chooseAccent(name)}
                  aria-label={label}
                  aria-pressed={accent === name}
                  title={label}
                >
                  {accent === name && <Check aria-hidden="true" />}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </PageFrame>
  )
}
