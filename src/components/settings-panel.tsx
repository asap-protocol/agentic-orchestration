"use client"

import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const ACCENT_COLORS = [
  { oklch: "oklch(0.576 0.204 262.881)", label: "Blue" },
  { oklch: "oklch(0.637 0.235 293.755)", label: "Violet" },
  { oklch: "oklch(0.647 0.177 164.364)", label: "Emerald" },
  { oklch: "oklch(0.756 0.178 66.29)", label: "Amber" },
  { oklch: "oklch(0.637 0.237 25.331)", label: "Red" },
]

export function SettingsPanel() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  const handleColorChange = (colorObj: { oklch: string; label: string }) => {
    try {
      localStorage.setItem("app-accent-color", colorObj.oklch)
      document.documentElement.style.setProperty("--primary", colorObj.oklch)
    } catch (e) {
      console.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="max-w-4xl p-8">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl leading-snug font-bold">Settings</h1>
        <p className="text-muted-foreground">Change how Agent Builder looks</p>
      </div>

      <Card className="border-border/80">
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
            <p className="text-sm font-medium">Accent color</p>
            <div className="flex gap-2">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color.label}
                  type="button"
                  onClick={() => handleColorChange(color)}
                  className="hover:border-foreground h-8 w-8 rounded-xl border-2 border-transparent transition-colors"
                  style={{ backgroundColor: color.oklch }}
                  aria-label={`Accent color ${color.label}`}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
