"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { cn } from "@/lib/utils"
import { Bot, ChevronLeft, ChevronRight, ExternalLink, Menu } from "lucide-react"
import { useState } from "react"
import { NAV_GROUPS, NAV_PAGES, SETTINGS_PAGE } from "@/components/nav-pages"
import { Button } from "@/components/ui/button"
import { UserMenu } from "@/components/user-menu"
import { env } from "@/lib/env"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

const isCurrent = (pathname: string, href: string) =>
  pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))

const NAV_ROW =
  "flex items-center gap-3 rounded-md px-3 py-2 transition-colors active:scale-[0.98] hover:bg-accent"

function SidebarContent({
  pathname,
  collapsed,
  onCollapseToggle,
  onNavClick,
  isMobile = false,
}: {
  pathname: string
  collapsed: boolean
  onCollapseToggle: () => void
  onNavClick?: () => void
  isMobile?: boolean
}) {
  const { data: session, status } = useSession()
  const user = session?.user
  const expanded = isMobile || !collapsed

  const pageLink = ({ href, name, icon: Icon }: (typeof NAV_PAGES)[number]) => {
    const isActive = isCurrent(pathname, href)
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavClick}
        aria-current={isActive ? "page" : undefined}
        aria-label={expanded ? undefined : name}
        title={expanded ? undefined : name}
        className={cn(
          NAV_ROW,
          "hover:text-accent-foreground",
          isActive && "bg-accent text-accent-foreground font-medium",
          !expanded && "justify-center px-2",
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {expanded && <span>{name}</span>}
      </Link>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between border-b p-4">
        {expanded && (
          <div className="flex items-center gap-2">
            <div className="bg-primary flex h-8 w-8 items-center justify-center rounded-lg">
              <Bot className="text-primary-foreground h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">Agent Builder</span>
          </div>
        )}
        {!isMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onCollapseToggle}
            className={cn(collapsed && "mx-auto")}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        )}
      </div>

      <nav aria-label="Main" className="flex-1 space-y-4 overflow-y-auto p-2">
        {NAV_GROUPS.map(({ label, pages }) => (
          <div key={label} role="group" aria-label={label} className="space-y-1">
            {expanded && (
              <p aria-hidden className="text-muted-foreground px-3 pb-1 text-xs font-medium">
                {label}
              </p>
            )}
            {pages.map(pageLink)}
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t p-2">
        {pageLink(SETTINGS_PAGE)}
        <a
          href={env.NEXT_PUBLIC_ASAP_PROTOCOL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open ASAP Protocol"
          className={cn(
            NAV_ROW,
            "text-muted-foreground hover:text-foreground",
            !expanded && "justify-center px-2",
          )}
        >
          <ExternalLink className="h-5 w-5 shrink-0" />
          {expanded && <span>ASAP Protocol</span>}
        </a>
      </div>

      <div className="border-t p-4">
        {status === "authenticated" && user ? (
          <div className={cn(collapsed && !isMobile && "flex justify-center")}>
            <UserMenu user={user} />
          </div>
        ) : (
          expanded && (
            <div className="text-muted-foreground text-xs">
              <a
                href={env.NEXT_PUBLIC_ASAP_PROTOCOL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                Powered by ASAP protocol.
              </a>
            </div>
          )
        )}
      </div>
    </>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  // The builder starts with a narrow sidebar, because the canvas needs the space.
  const area = pathname.startsWith("/builder") ? "builder" : "pages"
  const [isCollapsedIn, setIsCollapsedIn] = useState({ builder: true, pages: false })
  const collapsed = isCollapsedIn[area]
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <>
      {/* Mobile: hamburger trigger + Sheet (< lg) */}
      <div className="bg-card fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 border-b px-4 lg:hidden">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="active:scale-[0.98]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <div className="flex h-full flex-col pt-4">
              <SidebarContent
                pathname={pathname}
                collapsed={false}
                onCollapseToggle={() => {}}
                onNavClick={() => setMobileOpen(false)}
                isMobile
              />
            </div>
          </SheetContent>
        </Sheet>
        <span className="min-w-0 flex-1 truncate font-semibold">
          {NAV_PAGES.find(({ href }) => isCurrent(pathname, href))?.name ?? "Agent Builder"}
        </span>
      </div>

      {/* Desktop: sidebar (hidden below lg) */}
      <aside
        className={cn(
          "bg-card duration-slow hidden flex-col border-r transition-[width] lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <SidebarContent
          pathname={pathname}
          collapsed={collapsed}
          onCollapseToggle={() => setIsCollapsedIn({ ...isCollapsedIn, [area]: !collapsed })}
        />
      </aside>
    </>
  )
}
