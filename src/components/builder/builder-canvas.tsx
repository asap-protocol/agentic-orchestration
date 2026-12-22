"use client"

import type React from "react"

import { useState, useCallback, useEffect, useMemo, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  useReactFlow,
  useViewport,
  useNodesState,
  useEdgesState,
  type Node,
  type NodeProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import {
  Play,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Save,
  Undo,
  Redo,
  History,
  ArrowDownUp,
  FileQuestion,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson, jsonBody, type RequestError } from "@/lib/fetch-json"
import type { NodeType, Workflow } from "@/lib/workflow-types"
import { NodeSidebar } from "./node-sidebar"
import { CanvasNode } from "./canvas-node"
import { FrameNode } from "./frame-node"
import { NodePropertiesPanel } from "./node-properties-panel"
import useSWR, { mutate } from "swr"
import { ExecutionMonitor } from "./execution-monitor"
import { VersionHistoryPanel } from "./version-history-panel"
import { ExportImportDialog } from "./export-import-dialog"
import { BuilderCommandPalette } from "./builder-command-palette"
import { NodeContextMenu, PaneContextMenu } from "./builder-context-menu"
import { GlassContainer } from "@/components/ui/glass-container"
import {
  workflowNodesToReactFlow,
  workflowConnectionsToEdges,
} from "@/lib/builder/workflow-to-reactflow"
import { edgeTypes } from "./edges"
import { WorkflowSwitcher } from "./workflow-switcher"
import type { WorkflowNodeData, WorkflowNodeProps } from "./canvas-node"
import type { FrameNodeData } from "./frame-node"
import { GRID_SIZE, NODE_TYPES } from "./builder-constants"
import { useBuilderHistory } from "./hooks/use-builder-history"
import { useBuilderExecutionHighlight } from "./hooks/use-builder-execution-highlight"
import { useBuilderClipboard } from "./hooks/use-builder-clipboard"
import { useBuilderGraphMutations } from "./hooks/use-builder-graph-mutations"

const workflowHref = (id: string) => `/builder?workflow=${id}`

function BuilderCanvasInner({ workflowId }: { workflowId: string }) {
  const router = useRouter()
  const { screenToFlowPosition, zoomIn, zoomOut, fitView } = useReactFlow()
  const viewport = useViewport()

  const [showSidebar, setShowSidebar] = useState(true)
  const [showProperties, setShowProperties] = useState(true)
  const [showVersionHistory, setShowVersionHistory] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [menuType, setMenuType] = useState<"node" | "pane" | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null)
  const [menuNodeId, setMenuNodeId] = useState<string | null>(null)

  const {
    data: workflow,
    error: workflowError,
    mutate: reloadWorkflow,
  } = useSWR<Workflow, RequestError>(`/api/workflows/${workflowId}`, fetchJson, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })

  const {
    canUndo,
    canRedo,
    isHistoryTransitioning,
    saveToHistory,
    mutateWorkflow,
    handleUndo,
    handleRedo,
    handleRestoreVersion,
  } = useBuilderHistory({ workflowId, workflow })

  const {
    showExecutionMonitor,
    highlightedNodeId,
    highlightedEdgeIds,
    handleNodeHighlight,
    handleExecutionPath,
    handleCloseExecutionMonitor,
    handleToggleExecutionMonitor,
  } = useBuilderExecutionHighlight(workflow?.connections)

  const initialNodes = workflow ? workflowNodesToReactFlow(workflow.nodes) : []
  const initialEdges = workflow
    ? workflowConnectionsToEdges(workflow.connections, {
        nodes: workflow.nodes,
        runningEdgeIds: highlightedEdgeIds,
      })
    : []

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  const {
    isLayoutTransitioning,
    handleAssignToFrame,
    handleRemoveFromFrame,
    handleFrameLabelChange,
    handleConnect,
    handleNodeDragStop,
    handleAddNode,
    handleAddFrame,
    handleAutoLayout,
    handleDelete,
    handleSaveVersion,
  } = useBuilderGraphMutations({
    workflowId,
    workflow,
    saveToHistory,
    mutateWorkflow,
    screenToFlowPosition,
  })

  const selectedNodeIds = nodes.filter((n) => n.selected).map((n) => n.id)
  const selectedNodeId = selectedNodeIds[0] ?? null
  const selectedEdgeIds = edges.filter((e) => e.selected).map((e) => e.id)
  const selectedNode = workflow?.nodes.find((n) => n.id === selectedNodeId)

  const { handleCopy, handlePaste, handleDuplicate, handleDuplicateById, handleCopyById } =
    useBuilderClipboard({
      workflowId,
      selectedNodeIds,
      workflow,
      saveToHistory,
      mutateWorkflow,
    })

  useEffect(() => {
    if (!workflow) return
    let flowNodes = workflowNodesToReactFlow(workflow.nodes).map((n) => ({
      ...n,
      data: {
        ...n.data,
        isHighlighted: n.id === highlightedNodeId,
        customOnDelete: () => handleDelete([n.id]),
        ...(n.type === "frame" && {
          customOnLabelChange: (newLabel: string) => handleFrameLabelChange(n.id, newLabel),
        }),
      } as WorkflowNodeData & {
        customOnDelete?: () => void
        customOnLabelChange?: (l: string) => void
      },
    }))
    if (isLayoutTransitioning) {
      flowNodes = flowNodes.map((n) => ({
        ...n,
        style: {
          ...n.style,
          transition: "transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
        },
      }))
    }
    setNodes(flowNodes)
    setEdges(
      workflowConnectionsToEdges(workflow.connections, {
        nodes: workflow.nodes,
        runningEdgeIds: highlightedEdgeIds,
      }).map((edge) => ({
        ...edge,
        data: { ...edge.data, onDelete: () => handleDelete([], [edge.id]) },
      })),
    )
  }, [
    workflow,
    highlightedNodeId,
    highlightedEdgeIds,
    isLayoutTransitioning,
    handleDelete,
    handleFrameLabelChange,
    setNodes,
    setEdges,
  ])

  const handleSelectAll = useCallback(() => {
    setNodes((nds) => nds.map((n) => ({ ...n, selected: true })))
    setEdges((eds) => eds.map((e) => ({ ...e, selected: true })))
  }, [setNodes, setEdges])

  const handlePaneContextMenu = useCallback((event: React.MouseEvent | MouseEvent) => {
    event.preventDefault()
    setMenuType("pane")
    if ("clientX" in event) {
      setMenuPosition({ x: event.clientX, y: event.clientY })
    }
    setMenuNodeId(null)
  }, [])

  const handleNodeContextMenu = useCallback((event: React.MouseEvent, node: Node) => {
    event.preventDefault()
    event.stopPropagation()
    setMenuType("node")
    setMenuPosition({ x: event.clientX, y: event.clientY })
    setMenuNodeId(node.id)
  }, [])

  const handleCloseMenu = useCallback(() => {
    setMenuType(null)
    setMenuPosition(null)
    setMenuNodeId(null)
  }, [])

  const handleZoomIn = useCallback(() => zoomIn(), [zoomIn])
  const handleZoomOut = useCallback(() => zoomOut(), [zoomOut])
  const handleResetView = useCallback(() => fitView({ padding: 0.2 }), [fitView])

  const nodeTypes = useMemo(() => {
    return Object.fromEntries(
      NODE_TYPES.map((t) => [t, t === "frame" ? FrameNode : CanvasNode]),
    ) as Record<
      (typeof NODE_TYPES)[number],
      React.ComponentType<WorkflowNodeProps | NodeProps<Node<FrameNodeData, "frame">>>
    >
  }, [])

  useEffect(() => {
    const closeMenuOnResizeOrScroll = () => handleCloseMenu()
    window.addEventListener("resize", closeMenuOnResizeOrScroll)
    window.addEventListener("scroll", closeMenuOnResizeOrScroll, true)
    return () => {
      window.removeEventListener("resize", closeMenuOnResizeOrScroll)
      window.removeEventListener("scroll", closeMenuOnResizeOrScroll, true)
    }
  }, [handleCloseMenu])

  useEffect(() => {
    const handleCommandPaletteKey = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase()
      const isInput =
        activeTag === "input" ||
        activeTag === "textarea" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      if (isInput) return

      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault()
        setCommandPaletteOpen(true)
      } else if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    window.addEventListener("keydown", handleCommandPaletteKey)
    return () => window.removeEventListener("keydown", handleCommandPaletteKey)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase()
      const isInput =
        activeTag === "input" ||
        activeTag === "textarea" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      if (isInput) return

      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault()
        handleRedo()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "c") {
        e.preventDefault()
        handleCopy()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "v") {
        e.preventDefault()
        handlePaste()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "d") {
        e.preventDefault()
        handleDuplicate()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "a") {
        e.preventDefault()
        handleSelectAll()
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedNodeIds.length + selectedEdgeIds.length > 0
      ) {
        e.preventDefault()
        void handleDelete(selectedNodeIds, selectedEdgeIds)
      } else if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault()
        void handleSaveVersion()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "=") {
        e.preventDefault()
        handleZoomIn()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "-") {
        e.preventDefault()
        handleZoomOut()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "0") {
        e.preventDefault()
        handleResetView()
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "L") {
        e.preventDefault()
        void handleAutoLayout()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [
    handleUndo,
    handleRedo,
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleSelectAll,
    handleDelete,
    handleSaveVersion,
    handleZoomIn,
    handleZoomOut,
    handleResetView,
    handleAutoLayout,
    selectedNodeIds,
    selectedEdgeIds,
  ])

  if (workflowError?.status === 404) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="This workflow does not exist"
        description="Someone deleted it, or the address is wrong."
        actionLabel="Open the builder"
        actionHref="/builder"
      />
    )
  }

  if (!workflow) {
    return workflowError ? (
      <ErrorState
        title="Could not load the workflow"
        error={workflowError}
        onRetry={() => reloadWorkflow()}
      />
    ) : (
      <LoadingWorkflow />
    )
  }

  return (
    <div className="bg-background flex h-full min-h-0 overflow-hidden">
      <NodeSidebar
        isOpen={showSidebar}
        onToggle={() => setShowSidebar(!showSidebar)}
        onAddNode={handleAddNode}
      />

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="absolute top-4 right-4 left-4 z-50" data-testid="builder-toolbar">
          <GlassContainer className="shadow-sm" innerClassName="flex items-center gap-3 px-3 py-2">
            <div className="flex min-w-0 items-center gap-3">
              <h1 className="flex min-w-0">
                <WorkflowSwitcher
                  workflow={workflow}
                  onOpen={(id) => router.push(workflowHref(id))}
                  onDeleted={() => router.replace("/builder")}
                />
              </h1>
            </div>

            <div className="border-border/80 bg-background/70 ml-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border p-1">
              <ExportImportDialog
                workflowId={workflowId}
                onImportSuccess={({ id }) => {
                  void mutate("/api/workflows")
                  router.push(workflowHref(id))
                }}
              />
              <div className="bg-border/80 mx-1 h-4 w-px" />
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={handleUndo}
                disabled={!canUndo || isHistoryTransitioning}
                aria-label="Undo"
                title="Undo"
              >
                <Undo className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={handleRedo}
                disabled={!canRedo || isHistoryTransitioning}
                aria-label="Redo"
                title="Redo"
              >
                <Redo className="h-4 w-4" />
              </Button>
              <div className="bg-border/80 mx-1 h-4 w-px" />
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={handleAutoLayout}
                title="Auto Layout"
                aria-label="Auto Layout"
              >
                <ArrowDownUp className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={handleZoomOut}
                aria-label="Zoom out"
                title="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span
                className="text-muted-foreground w-10 text-center text-xs font-medium select-none"
                aria-live="polite"
              >
                {Math.round((viewport?.zoom ?? 1) * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                title="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={handleResetView}
                aria-label="Fit view"
                title="Fit view"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
              <div className="bg-border/80 mx-1 h-4 w-px" />
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-accent h-8 w-8 rounded-lg"
                onClick={() => setShowVersionHistory(!showVersionHistory)}
                aria-label="Version history"
                title="Version history"
              >
                <History className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-primary/20 bg-primary/10 text-primary hover:bg-primary/20 ml-1 h-8 gap-2 rounded-xl"
                onClick={handleToggleExecutionMonitor}
              >
                <Play className="h-3.5 w-3.5" />
                {showExecutionMonitor ? "Close" : "Run"}
              </Button>
              <Button size="sm" className="h-8 gap-2 rounded-xl" onClick={handleSaveVersion}>
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
            </div>
          </GlassContainer>
        </div>

        <div
          className="bg-background relative h-full w-full flex-1"
          data-testid="builder-canvas"
          onDragOver={(e) => {
            e.preventDefault()
            e.dataTransfer.dropEffect = "move"
          }}
          onDrop={(e) => {
            e.preventDefault()
            const raw = e.dataTransfer.getData("application/json")
            if (!raw) return
            try {
              const { type } = JSON.parse(raw) as { type: NodeType; label: string }
              if (!type || !NODE_TYPES.includes(type)) return
              const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY })
              const snapped = {
                x: Math.round(flowPos.x / GRID_SIZE) * GRID_SIZE,
                y: Math.round(flowPos.y / GRID_SIZE) * GRID_SIZE,
              }
              void handleAddNode(type, snapped)
            } catch {
              // Ignore invalid JSON from clipboard
            }
          }}
        >
          <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.04)_0%,transparent_75%)]" />

          <ReactFlow
            nodes={nodes}
            edges={edges}
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onNodeDragStop={handleNodeDragStop}
            onPaneContextMenu={handlePaneContextMenu}
            onNodeContextMenu={handleNodeContextMenu}
            onPaneClick={handleCloseMenu}
            onNodeClick={handleCloseMenu}
            nodeTypes={nodeTypes}
            snapToGrid
            snapGrid={[GRID_SIZE, GRID_SIZE]}
            fitView
            minZoom={0.25}
            maxZoom={2}
            panOnDrag={[1, 2]}
            panOnScroll
            zoomOnScroll
            zoomOnPinch
            zoomOnDoubleClick={false}
            selectNodesOnDrag={false}
            deleteKeyCode={null}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={GRID_SIZE} size={1} color="rgba(255,255,255,0.03)" />
            <Button
              variant="ghost"
              size="sm"
              className="border-border/80 bg-card/80 text-muted-foreground hover:text-foreground absolute right-4 bottom-4 h-8 rounded-lg border px-2.5 text-xs"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open command palette"
            >
              <kbd className="font-mono">⌘K</kbd>
              <span className="ml-1.5">Commands</span>
            </Button>

            {menuType === "pane" && menuPosition && (
              <div
                className="pointer-events-none fixed z-[100]"
                style={{ top: menuPosition.y, left: menuPosition.x }}
              >
                <PaneContextMenu
                  onPaste={() => {
                    void handlePaste()
                    handleCloseMenu()
                  }}
                  onAutoLayout={() => {
                    void handleAutoLayout()
                    handleCloseMenu()
                  }}
                  onAddFrame={() => {
                    handleAddFrame()
                    handleCloseMenu()
                  }}
                  open={true}
                  onOpenChange={(open) => !open && handleCloseMenu()}
                >
                  <div className="h-px w-px" />
                </PaneContextMenu>
              </div>
            )}

            {menuType === "node" && menuPosition && menuNodeId && (
              <div
                className="pointer-events-none fixed z-[100]"
                style={{ top: menuPosition.y, left: menuPosition.x }}
              >
                <NodeContextMenu
                  nodeId={menuNodeId}
                  nodeType={workflow.nodes.find((n) => n.id === menuNodeId)?.type}
                  parentId={workflow.nodes.find((n) => n.id === menuNodeId)?.parentId || undefined}
                  onDuplicate={() => {
                    void handleDuplicateById(menuNodeId)
                    handleCloseMenu()
                  }}
                  onCopy={() => {
                    void handleCopyById(menuNodeId)
                    handleCloseMenu()
                  }}
                  onDelete={() => {
                    void handleDelete([menuNodeId])
                    handleCloseMenu()
                  }}
                  onAssignToFrame={(nodeId, frameId) => {
                    void handleAssignToFrame(nodeId, frameId)
                    handleCloseMenu()
                  }}
                  onRemoveFromFrame={(nodeId) => {
                    void handleRemoveFromFrame(nodeId)
                    handleCloseMenu()
                  }}
                  frames={workflow.nodes.filter((n) => n.type === "frame")}
                  open={true}
                  onOpenChange={(open) => !open && handleCloseMenu()}
                >
                  <div className="h-px w-px" />
                </NodeContextMenu>
              </div>
            )}
          </ReactFlow>
        </div>
      </div>

      <NodePropertiesPanel
        isOpen={showProperties}
        onToggle={() => setShowProperties(!showProperties)}
        node={selectedNode}
        workflowId={workflowId}
        onUpdate={() => mutate(`/api/workflows/${workflowId}`)}
      />

      <VersionHistoryPanel
        workflowId={workflowId}
        isOpen={showVersionHistory}
        onToggle={() => setShowVersionHistory(!showVersionHistory)}
        onRestoreVersion={handleRestoreVersion}
      />

      <ExecutionMonitor
        workflowId={workflowId}
        isOpen={showExecutionMonitor}
        onClose={handleCloseExecutionMonitor}
        onNodeHighlight={handleNodeHighlight}
        onExecutionPath={handleExecutionPath}
      />

      <BuilderCommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        onSave={handleSaveVersion}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAutoLayout={handleAutoLayout}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitView={handleResetView}
        onAddNode={handleAddNode}
        onAddFrame={handleAddFrame}
        canUndo={canUndo}
        canRedo={canRedo}
      />
    </div>
  )
}

function LoadingWorkflow() {
  return (
    <div className="bg-background flex h-full min-h-0 items-center justify-center">
      <div className="text-muted-foreground">Loading workflow...</div>
    </div>
  )
}

/** Goes to the workflow that changed last. A workspace without workflows gets an empty one. */
function OpenLatestWorkflow() {
  const router = useRouter()
  const {
    data: workflows,
    error: listError,
    isValidating,
    mutate: reloadList,
  } = useSWR<Workflow[], Error>("/api/workflows", fetchJson, { revalidateOnFocus: false })
  const [createError, setCreateError] = useState<Error | null>(null)
  const isCreatingRef = useRef(false)

  useEffect(() => {
    if (!workflows || isValidating || createError) return
    if (workflows.length > 0) {
      router.replace(workflowHref(workflows[0].id))
    } else if (!isCreatingRef.current) {
      isCreatingRef.current = true
      fetchJson<Workflow>("/api/workflows", jsonBody("POST", {}))
        .then(({ id }) => router.replace(workflowHref(id)))
        .catch(setCreateError)
        .finally(() => (isCreatingRef.current = false))
    }
  }, [workflows, isValidating, createError, router])

  if (createError) {
    return (
      <ErrorState
        title="Could not create a workflow"
        error={createError}
        onRetry={() => setCreateError(null)}
      />
    )
  }
  if (listError) {
    return (
      <ErrorState
        title="Could not load your workflows"
        error={listError}
        onRetry={() => reloadList()}
      />
    )
  }
  return <LoadingWorkflow />
}

/** The address says which workflow is open: `/builder?workflow=<id>`. */
export function BuilderCanvas() {
  const workflowId = useSearchParams().get("workflow")
  if (!workflowId) return <OpenLatestWorkflow />
  return (
    <ReactFlowProvider key={workflowId}>
      <BuilderCanvasInner workflowId={workflowId} />
    </ReactFlowProvider>
  )
}
