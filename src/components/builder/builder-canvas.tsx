"use client"

import type React from "react"

import { useState, useCallback, useEffect, useMemo, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  useReactFlow,
  useNodesInitialized,
  useNodesState,
  useEdgesState,
  type Node,
  type NodeProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { FileQuestion } from "lucide-react"
import { setUrlParam } from "@/components/filter-bar"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson, jsonBody, type RequestError } from "@/lib/fetch-json"
import type { NodeType, Workflow, WorkflowVersion } from "@/lib/workflow-types"
import { NodeSidebar } from "./node-sidebar"
import { CanvasNode } from "./canvas-node"
import { FrameNode } from "./frame-node"
import { NodePropertiesPanel } from "./node-properties-panel"
import useSWR from "swr"
import { ExecutionMonitor } from "./execution-monitor"
import { VersionHistoryPanel } from "./version-history-panel"
import { BuilderToolbar, CanvasControls } from "./builder-toolbar"
import { BuilderCommandPalette } from "./builder-command-palette"
import { NodeContextMenu, PaneContextMenu } from "./builder-context-menu"
import {
  workflowNodesToReactFlow,
  workflowConnectionsToEdges,
} from "@/lib/builder/workflow-to-reactflow"
import { edgeTypes } from "./edges"
import { WorkflowSwitcher } from "./workflow-switcher"
import type { WorkflowNodeData, WorkflowNodeProps } from "./canvas-node"
import type { FrameNodeData } from "./frame-node"
import { GRID_SIZE } from "./builder-constants"
import { NODE_TYPES } from "./node-types"
import { useBuilderHistory } from "./hooks/use-builder-history"
import { useBuilderExecutionHighlight } from "./hooks/use-builder-execution-highlight"
import { useBuilderClipboard } from "./hooks/use-builder-clipboard"
import { useShowWorkflow } from "./hooks/use-show-workflow"
import { useNodeDrafts, type DraftStatus } from "./hooks/use-node-drafts"
import { requestsSettled } from "./safe-fetch"
import { useBuilderGraphMutations } from "./hooks/use-builder-graph-mutations"

/** A smaller workflow fits on the screen. */
const MINI_MAP_FROM = 12

const workflowHref = (id: string) => `/builder?workflow=${id}`

function BuilderCanvasInner({ workflowId }: { workflowId: string }) {
  const router = useRouter()
  const { screenToFlowPosition, zoomIn, zoomOut, fitView } = useReactFlow()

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

  const { drafts, hasDrafts, draftStatus, editNode, flushDrafts } = useNodeDrafts({
    workflowId,
    workflow,
    saveToHistory,
  })
  // Undo would write the workflow without the text that is not saved yet.
  const canUndoNow = canUndo && !isHistoryTransitioning && !hasDrafts
  const canRedoNow = canRedo && !isHistoryTransitioning && !hasDrafts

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

  const addedIdsRef = useRef<string[]>([])
  const selectWhenLoaded = useCallback((ids: string[]) => {
    addedIdsRef.current = ids
  }, [])

  const showWorkflow = useShowWorkflow()
  const areNodesMeasured = useNodesInitialized()
  const nextViewRef = useRef<"opened" | "arranged" | null>("opened")
  const showWhenArranged = useCallback(() => {
    nextViewRef.current = "arranged"
  }, [])
  useEffect(() => {
    // The first node of an empty workflow must stay where the user put it.
    if (workflow?.nodes.length === 0) nextViewRef.current = null
    if (!nextViewRef.current || !areNodesMeasured) return
    showWorkflow(nextViewRef.current === "arranged" ? { duration: 240 } : undefined)
    nextViewRef.current = null
  }, [workflow, nodes, areNodesMeasured, showWorkflow])

  const {
    isLayoutTransitioning,
    handleAssignToFrame,
    handleRemoveFromFrame,
    handleFrameLabelChange,
    handleConnect,
    handleBranchLabelChange,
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
    onAdded: selectWhenLoaded,
    onArranged: showWhenArranged,
  })

  const saveVersion = useCallback(async () => {
    if (await flushDrafts()) await handleSaveVersion("Manual save")
  }, [flushDrafts, handleSaveVersion])

  const restoreVersion = async (version: WorkflowVersion, isCurrentSaved: boolean) => {
    const isSafe =
      (await flushDrafts()) &&
      (isCurrentSaved || (await handleSaveVersion(`Before the restore of ${version.name}`)))
    if (isSafe) await handleRestoreVersion(version)
  }

  const prepareRun = useCallback(async () => {
    const isSaved = await flushDrafts()
    await requestsSettled()
    return isSaved
  }, [flushDrafts])

  const selectedNodeIds = nodes.filter((n) => n.selected).map((n) => n.id)
  const selectedEdgeIds = edges.filter((e) => e.selected).map((e) => e.id)
  const savedNode =
    selectedNodeIds.length === 1
      ? workflow?.nodes.find((n) => n.id === selectedNodeIds[0])
      : undefined
  const selectedNode = savedNode && { ...savedNode, data: drafts[savedNode.id] ?? savedNode.data }

  const { handleCopy, handlePaste, handleDuplicate, handleDuplicateById, handleCopyById } =
    useBuilderClipboard({
      workflowId,
      selectedNodeIds,
      workflow,
      saveToHistory,
      mutateWorkflow,
      onNodesAdded: selectWhenLoaded,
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
          transition: "transform var(--duration-slow) var(--ease-out)",
        },
      }))
    }
    // The server does not know what is selected: keep it, or move it to what the user just added.
    const addedIds = addedIdsRef.current
    const hasAdded = [...workflow.nodes, ...workflow.connections].some(({ id }) =>
      addedIds.includes(id),
    )
    if (hasAdded) addedIdsRef.current = []
    const isSelectedIn = (current: { id: string; selected?: boolean }[], id: string) =>
      hasAdded ? addedIds.includes(id) : current.some((c) => c.id === id && c.selected)
    setNodes((current) =>
      flowNodes.map((n) => ({
        ...n,
        // React Flow hides a node without a size, and a click then goes to the pane behind it.
        measured: current.find((c) => c.id === n.id)?.measured,
        selected: isSelectedIn(current, n.id),
      })),
    )
    setEdges((current) =>
      workflowConnectionsToEdges(workflow.connections, {
        nodes: workflow.nodes,
        runningEdgeIds: highlightedEdgeIds,
      }).map((edge) => ({
        ...edge,
        selected: isSelectedIn(current, edge.id),
        data: {
          ...edge.data,
          onDelete: () => handleDelete([], [edge.id]),
          ...(workflow.nodes.some(({ id, type }) => id === edge.source && type === "condition") && {
            onLabelChange: (label: string) => handleBranchLabelChange(edge.id, label),
          }),
        },
      })),
    )
  }, [
    workflow,
    highlightedNodeId,
    highlightedEdgeIds,
    isLayoutTransitioning,
    handleDelete,
    handleFrameLabelChange,
    handleBranchLabelChange,
    setNodes,
    setEdges,
  ])

  const handleSelect = useCallback(
    (nodeIds: string[]) => {
      setNodes((nds) => nds.map((n) => ({ ...n, selected: nodeIds.includes(n.id) })))
      setEdges((eds) => eds.map((e) => ({ ...e, selected: false })))
    },
    [setNodes, setEdges],
  )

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
      Object.keys(NODE_TYPES).map((t) => [t, t === "frame" ? FrameNode : CanvasNode]),
    ) as Record<
      NodeType,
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
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault()
        setCommandPaletteOpen(true)
        return
      }

      const activeTag = document.activeElement?.tagName.toLowerCase()
      const isInput =
        activeTag === "input" ||
        activeTag === "textarea" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      if (isInput) return

      if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    window.addEventListener("keydown", handleCommandPaletteKey)
    return () => window.removeEventListener("keydown", handleCommandPaletteKey)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault()
        void saveVersion()
        return
      }

      const activeTag = document.activeElement?.tagName.toLowerCase()
      const isInput =
        activeTag === "input" ||
        activeTag === "textarea" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      if (isInput) return

      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault()
        if (canUndoNow) handleUndo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault()
        if (canRedoNow) handleRedo()
      } else if ((e.ctrlKey || e.metaKey) && e.key === "c") {
        if (window.getSelection()?.toString()) return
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
    saveVersion,
    canUndoNow,
    canRedoNow,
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
    <div className="bg-background flex h-full min-h-0 flex-col overflow-hidden">
      <BuilderToolbar
        canUndo={canUndoNow}
        canRedo={canRedoNow}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isVersionHistoryOpen={showVersionHistory}
        onToggleVersionHistory={() => setShowVersionHistory(!showVersionHistory)}
        onSaveVersion={saveVersion}
        isRunOpen={showExecutionMonitor}
        onToggleRun={handleToggleExecutionMonitor}
      >
        <h1 className="flex min-w-0">
          <WorkflowSwitcher
            workflow={workflow}
            onOpen={(id) => router.push(workflowHref(id))}
            onDeleted={() => router.replace("/builder")}
          />
        </h1>
        <DraftStatusText status={draftStatus} onRetry={flushDrafts} />
      </BuilderToolbar>

      {/* Clip, not hidden: a panel that slides in must not scroll the canvas, which closes the menus. */}
      <div className="relative flex min-h-0 flex-1 overflow-clip">
        <NodeSidebar onAddNode={handleAddNode}>
          <CanvasControls onAutoLayout={handleAutoLayout} />
        </NodeSidebar>

        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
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
                const { type } = JSON.parse(raw) as { type: NodeType }
                if (!Object.hasOwn(NODE_TYPES, type)) return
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
              <Background gap={GRID_SIZE} size={1} color="var(--border)" />
              {workflow.nodes.length > MINI_MAP_FROM && (
                <MiniMap
                  position="bottom-left"
                  pannable
                  zoomable
                  className="!bg-card rounded-lg border"
                  maskColor="color-mix(in oklab, var(--background) 70%, transparent)"
                  nodeColor={({ type }) => `var(--${NODE_TYPES[type as NodeType].colorToken})`}
                />
              )}
              <Button
                variant="outline"
                size="sm"
                className="bg-card text-muted-foreground absolute right-4 bottom-4 hidden text-xs xl:inline-flex"
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Open command palette"
              >
                <kbd className="font-mono">⌘K</kbd>
                <span>Commands</span>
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
                    parentId={
                      workflow.nodes.find((n) => n.id === menuNodeId)?.parentId || undefined
                    }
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
          node={selectedNode}
          onClose={() => handleSelect([])}
          onChange={(data) => selectedNode && editNode(selectedNode.id, data)}
          onCommit={flushDrafts}
          branches={workflow.connections
            .filter(({ sourceId }) => sourceId === selectedNode?.id)
            .map(({ id, label, targetId }) => ({
              id,
              label,
              targetLabel: workflow.nodes.find((n) => n.id === targetId)?.data.label ?? targetId,
            }))}
          onBranchLabelChange={handleBranchLabelChange}
        />

        <VersionHistoryPanel
          workflow={workflow}
          isOpen={showVersionHistory}
          onClose={() => setShowVersionHistory(false)}
          onRestoreVersion={restoreVersion}
        />

        <ExecutionMonitor
          workflowId={workflowId}
          isOpen={showExecutionMonitor}
          onClose={handleCloseExecutionMonitor}
          prepareRun={prepareRun}
          onNodeHighlight={handleNodeHighlight}
          onExecutionPath={handleExecutionPath}
        />
      </div>

      <BuilderCommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        onSave={saveVersion}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAutoLayout={handleAutoLayout}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitView={handleResetView}
        onAddNode={handleAddNode}
        onAddFrame={handleAddFrame}
        canUndo={canUndoNow}
        canRedo={canRedoNow}
      />
    </div>
  )
}

function DraftStatusText({ status, onRetry }: { status: DraftStatus; onRetry: () => void }) {
  return (
    <div role="status" className="text-muted-foreground shrink-0 text-xs">
      {status === "saving" && "Saving..."}
      {status === "saved" && "Saved"}
      {status === "failed" && (
        <span className="text-destructive-text">
          Not saved.{" "}
          <button type="button" className="underline underline-offset-4" onClick={onRetry}>
            Try again
          </button>
        </span>
      )}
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
      setUrlParam("workflow", workflows[0].id)
    } else if (!isCreatingRef.current) {
      isCreatingRef.current = true
      fetchJson<Workflow>("/api/workflows", jsonBody("POST", {}))
        .then(({ id }) => setUrlParam("workflow", id))
        .catch(setCreateError)
        .finally(() => (isCreatingRef.current = false))
    }
  }, [workflows, isValidating, createError])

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
