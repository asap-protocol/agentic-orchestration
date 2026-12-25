"use client"

import { useEffect, useEffectEvent } from "react"

interface Shortcut {
  label: string
  keys: string
  matches: (event: KeyboardEvent, isMod: boolean) => boolean
  /** Also while the user types in a field. */
  isGlobal?: boolean
}

const letter = (event: KeyboardEvent) => event.key.toLowerCase()

export const SHORTCUTS = {
  run: {
    label: "Run the workflow",
    keys: "⌘Enter",
    matches: (event, isMod) => isMod && event.key === "Enter",
    isGlobal: true,
  },
  openCommands: {
    label: "Find a command",
    keys: "⌘K",
    matches: (event, isMod) => isMod && letter(event) === "k",
    isGlobal: true,
  },
  saveVersion: {
    label: "Save a version",
    keys: "⌘S",
    matches: (event, isMod) => isMod && letter(event) === "s",
    isGlobal: true,
  },
  undo: {
    label: "Undo",
    keys: "⌘Z",
    matches: (event, isMod) => isMod && letter(event) === "z" && !event.shiftKey,
  },
  redo: {
    label: "Redo",
    keys: "⌘⇧Z",
    matches: (event, isMod) =>
      isMod && (letter(event) === "y" || (letter(event) === "z" && event.shiftKey)),
  },
  copy: {
    label: "Copy the selected nodes",
    keys: "⌘C",
    // A selected text is what the user wants to copy.
    matches: (event, isMod) => isMod && letter(event) === "c" && !window.getSelection()?.toString(),
  },
  paste: {
    label: "Paste",
    keys: "⌘V",
    matches: (event, isMod) => isMod && letter(event) === "v",
  },
  duplicate: {
    label: "Duplicate the selected nodes",
    keys: "⌘D",
    matches: (event, isMod) => isMod && letter(event) === "d",
  },
  selectAll: {
    label: "Select all",
    keys: "⌘A",
    matches: (event, isMod) => isMod && letter(event) === "a",
  },
  deleteSelected: {
    label: "Delete what is selected",
    keys: "Delete",
    matches: (event) => event.key === "Delete" || event.key === "Backspace",
  },
  clearSelection: {
    label: "Clear the selection",
    keys: "Esc",
    matches: (event) => event.key === "Escape",
  },
  openNodeMenu: {
    label: "Open the menu of the node",
    keys: "⇧F10",
    matches: (event) => event.key === "F10" && event.shiftKey,
  },
  autoLayout: {
    label: "Arrange the nodes",
    keys: "⌘⇧L",
    matches: (event, isMod) => isMod && event.shiftKey && letter(event) === "l",
  },
  zoomIn: {
    label: "Zoom in",
    keys: "⌘+",
    matches: (event, isMod) => isMod && event.key === "=",
  },
  zoomOut: {
    label: "Zoom out",
    keys: "⌘-",
    matches: (event, isMod) => isMod && event.key === "-",
  },
  fitView: {
    label: "Show the whole workflow",
    keys: "⌘0",
    matches: (event, isMod) => isMod && event.key === "0",
  },
  help: {
    label: "Show the shortcuts",
    keys: "?",
    matches: (event) => event.key === "?",
  },
} satisfies Record<string, Shortcut>

const isTyping = () => {
  const element = document.activeElement as HTMLElement | null
  return Boolean(element?.matches("input, textarea") || element?.isContentEditable)
}

export function useBuilderShortcuts(
  /** Without it, only the run has a shortcut. */
  canEdit: boolean,
  actions: Record<keyof typeof SHORTCUTS, () => void>,
) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // A menu or a dialog used the key, for example to close.
    if (event.defaultPrevented) return
    const isMod = event.ctrlKey || event.metaKey
    for (const [id, shortcut] of Object.entries<Shortcut>(SHORTCUTS)) {
      if (!shortcut.matches(event, isMod) || (isTyping() && !shortcut.isGlobal)) continue
      if (!canEdit && id !== "run") return
      event.preventDefault()
      actions[id as keyof typeof SHORTCUTS]()
      return
    }
  })

  useEffect(() => {
    // The app listens on the window, after this one, for the keys that the builder does not use.
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])
}
