import {
  Bot,
  Globe,
  History,
  House,
  LayoutTemplate,
  Plug,
  Server,
  Settings,
  Workflow,
  Wrench,
} from "lucide-react"

export const SETTINGS_PAGE = { href: "/settings", name: "Settings", icon: Settings }

/** The heading and the browser title of a page must have the same name. `e2e/app.spec.ts` checks it. */
export const NAV_GROUPS = [
  {
    label: "Build",
    pages: [
      { href: "/", name: "Home", icon: House },
      { href: "/builder", name: "Workflows", icon: Workflow },
      { href: "/agents", name: "Agents", icon: Bot },
      { href: "/templates", name: "Templates", icon: LayoutTemplate },
    ],
  },
  { label: "Run", pages: [{ href: "/runs", name: "Runs", icon: History }] },
  {
    label: "Connect",
    pages: [
      { href: "/registry", name: "Agent registry", icon: Globe },
      { href: "/connectors", name: "Connectors", icon: Plug },
      { href: "/mcp", name: "MCP servers", icon: Server },
      { href: "/tools", name: "Tools", icon: Wrench },
    ],
  },
]

export const NAV_PAGES = [...NAV_GROUPS.flatMap(({ pages }) => pages), SETTINGS_PAGE]
