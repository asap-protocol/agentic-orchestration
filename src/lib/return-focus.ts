const openers = new WeakMap<EventTarget, Element | null>()

/** An opener can go away with its own menu or dialog, so what opened that one counts. */
function liveOpener(opener: Element | null | undefined): Element | null {
  if (!opener || opener.isConnected) return opener ?? null
  const layer = opener.closest('[role="menu"], [role="dialog"], [role="alertdialog"]')
  if (!layer) return null
  return (
    liveOpener(openers.get(layer)) ??
    document.getElementById(layer.getAttribute("aria-labelledby") ?? "") ??
    document.querySelector(`[aria-controls="${layer.id}"]`)
  )
}

/**
 * Props for the content of a dialog. Radix gives the focus back only to its own trigger, and most
 * dialogs here open from a state, so without this the focus goes to the start of the page.
 */
export const returnFocus = {
  onOpenAutoFocus: ({ target }: Event) => {
    openers.set(target!, document.activeElement)
  },
  onCloseAutoFocus: (event: Event) => {
    event.preventDefault()
    // Something else can have the focus already, for example a node that the dialog added.
    if (document.activeElement !== document.body) return
    ;(liveOpener(openers.get(event.target!)) as HTMLElement | null)?.focus()
  },
}
