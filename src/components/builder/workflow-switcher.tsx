"use client"

import { useState } from "react"
import useSWR, { mutate } from "swr"
import { toast } from "sonner"
import { Check, ChevronsUpDown, Copy, Download, Pencil, Plus, Trash2, Upload } from "lucide-react"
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
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { fetchJson, jsonBody } from "@/lib/fetch-json"
import type { Workflow } from "@/lib/workflow-types"
import { ImportWorkflowDialog } from "./import-workflow-dialog"
import { safeFetch } from "./safe-fetch"

interface WorkflowSwitcherProps {
  workflow: Workflow
  onOpen: (workflowId: string) => void
  onDeleted: () => void
}

/** The name of the open workflow. Opens a menu to go to another one, or to change this one. */
export function WorkflowSwitcher({ workflow, onOpen, onDeleted }: WorkflowSwitcherProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<"import" | "rename" | "delete" | null>(null)
  const { data: workflows, error } = useSWR<Workflow[]>("/api/workflows", fetchJson, {
    revalidateOnFocus: false,
  })
  const url = `/api/workflows/${workflow.id}`

  const closeMenuAnd = (action: () => void) => () => {
    setMenuOpen(false)
    action()
  }

  const openCreated = ({ id }: Workflow) => {
    void mutate("/api/workflows")
    onOpen(id)
  }

  const create = async (content: Partial<Workflow>) => {
    const init = jsonBody("POST", content)
    const res = await safeFetch("Could not create the workflow", "/api/workflows", init)
    if (res.ok) openCreated(await res.json())
  }

  const download = async () => {
    const res = await safeFetch("Could not export the workflow", `${url}/export`)
    if (!res.ok) return
    const link = document.createElement("a")
    link.href = URL.createObjectURL(await res.blob())
    link.download = `${workflow.name}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    toast.success("Workflow exported")
  }

  const rename = async (name: string) => {
    const init = jsonBody("PATCH", { name })
    const res = await safeFetch("Could not rename the workflow", url, init)
    if (!res.ok) return
    setDialog(null)
    void mutate(url)
    void mutate("/api/workflows")
  }

  const remove = async () => {
    const res = await safeFetch("Could not delete the workflow", url, { method: "DELETE" })
    if (!res.ok) return
    toast.success(`Deleted ${workflow.name}`)
    await mutate("/api/workflows")
    onDeleted()
  }

  return (
    <>
      <Popover open={menuOpen} onOpenChange={setMenuOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className="min-w-0 gap-1.5 rounded-lg px-2">
            <span className="truncate font-semibold tracking-tight">{workflow.name}</span>
            <ChevronsUpDown className="text-muted-foreground h-3.5 w-3.5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="p-0">
          <Command
            filter={(_id, search, keywords) =>
              keywords?.join(" ").toLowerCase().includes(search.toLowerCase()) ? 1 : 0
            }
          >
            <CommandInput placeholder="Find a workflow" />
            <CommandList className="max-h-none">
              <CommandEmpty>No workflow with this name</CommandEmpty>
              <CommandGroup heading="Workflows" className="max-h-48 overflow-y-auto">
                {error && (
                  <p className="text-destructive-text px-2 py-1.5 text-sm">
                    Could not load your workflows: {error.message}
                  </p>
                )}
                {workflows?.map(({ id, name }) => (
                  <CommandItem
                    key={id}
                    value={id}
                    keywords={[name]}
                    onSelect={closeMenuAnd(() => id !== workflow.id && onOpen(id))}
                  >
                    <span className="truncate">{name}</span>
                    {id === workflow.id && <Check className="ml-auto" aria-label="Open now" />}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  value="new"
                  keywords={["New workflow"]}
                  onSelect={closeMenuAnd(() => create({}))}
                >
                  <Plus />
                  New workflow
                </CommandItem>
                <CommandItem
                  value="import"
                  keywords={["Import"]}
                  onSelect={closeMenuAnd(() => setDialog("import"))}
                >
                  <Upload />
                  Import
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  value="rename"
                  keywords={["Rename"]}
                  onSelect={closeMenuAnd(() => setDialog("rename"))}
                >
                  <Pencil />
                  Rename
                </CommandItem>
                <CommandItem
                  value="duplicate"
                  keywords={["Duplicate"]}
                  onSelect={closeMenuAnd(() => {
                    const { name, description, nodes, connections } = workflow
                    void create({ name: `${name} (copy)`, description, nodes, connections })
                  })}
                >
                  <Copy />
                  Duplicate
                </CommandItem>
                <CommandItem value="export" keywords={["Export"]} onSelect={closeMenuAnd(download)}>
                  <Download />
                  Export
                </CommandItem>
                <CommandItem
                  value="delete"
                  keywords={["Delete"]}
                  className="text-destructive-text data-[selected=true]:text-destructive-text"
                  onSelect={closeMenuAnd(() => setDialog("delete"))}
                >
                  <Trash2 className="text-destructive-text" />
                  Delete
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <ImportWorkflowDialog
        open={dialog === "import"}
        onClose={() => setDialog(null)}
        onImported={openCreated}
      />

      <Dialog open={dialog === "rename"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent aria-describedby={undefined}>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              const name = String(new FormData(event.currentTarget).get("name")).trim()
              if (name) void rename(name)
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename workflow</DialogTitle>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="workflow-name">Name</Label>
              <Input id="workflow-name" name="name" defaultValue={workflow.name} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit">Rename</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "delete"} onOpenChange={(open) => !open && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {workflow.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its saved versions and its runs are deleted too. You cannot undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={remove}
            >
              Delete workflow
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
