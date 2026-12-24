"use client"

import { type ReactNode, useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ConfirmDialogProps {
  /** The question, with the name of the item. The dialog is open while there is one. */
  title: string | null
  /** What the user loses. */
  description: ReactNode
  /** The words on the button that deletes. */
  action: string
  onConfirm: () => void
  onClose: () => void
}

/** Asks before the app deletes something. */
export function ConfirmDialog({
  title,
  description,
  action,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  // Keeps the name on the screen while the dialog fades out.
  const [lastTitle, setLastTitle] = useState(title)
  if (title && title !== lastTitle) setLastTitle(title)

  return (
    <AlertDialog open={title !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="wrap-anywhere">
        <AlertDialogHeader>
          <AlertDialogTitle>{lastTitle}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={onConfirm}
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
