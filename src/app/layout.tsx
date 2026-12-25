import type React from "react"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import "./globals.css"
import { Sidebar } from "@/components/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/components/auth-provider"
import { CSP_NONCE_HEADER } from "@/lib/csp-nonce-header"
import { cn } from "@/lib/utils"
import { auth } from "@/auth"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
})

export const metadata: Metadata = {
  title: { template: "%s · Agent Builder", default: "Agent Builder" },
  description: "Build, configure, and run AI agents with tool execution capabilities",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Set by src/proxy.ts on each request. If absent (e.g. misconfigured matcher), inline script may be blocked by CSP.
  const nonce = (await headers()).get(CSP_NONCE_HEADER) ?? undefined
  const session = await auth()

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {nonce ? (
          <script
            nonce={nonce}
            dangerouslySetInnerHTML={{
              __html: `
              try {
                const accent = localStorage.getItem("app-accent-color")
                if (accent) document.documentElement.dataset.accent = accent
              } catch (e) {
                console.warn("Accent color restoration failed:", e)
              }
            `,
            }}
          />
        ) : null}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          storageKey="agent-builder-theme"
          nonce={nonce}
        >
          <AuthProvider session={session}>
            <div className="bg-background text-foreground flex h-screen">
              {session && (
                <>
                  <a
                    href="#content"
                    className="bg-popover sr-only z-50 rounded-md border px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
                  >
                    Skip to content
                  </a>
                  <Sidebar />
                </>
              )}
              {/* The padding is the height of the menu bar on small screens. */}
              <main
                id="content"
                tabIndex={-1}
                className={cn("flex-1 overflow-auto outline-none", session && "pt-14 lg:pt-0")}
              >
                {children}
              </main>
            </div>
            <Toaster position="bottom-right" richColors />
            <Analytics />
            <SpeedInsights />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
