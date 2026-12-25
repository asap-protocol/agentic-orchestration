"use client"

import type React from "react"

import { useState, useCallback, useEffect, useEffectEvent, useMemo, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  useReactFlow,
  useNodesState,
  useEdgesState,
  type Node,
  type NodeProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { FileQuestion } from "lucide-react"
import { setUrlParam } from "@/components/filter-bar"
import { Button } from "@/components/ui/button"
import { useIsMobile } from "@/hooks/use-mobile"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson, jsonBody, type RequestError } from "@/lib/fetch-json"
import type { NodeType, Workflow, WorkflowVersion } from "@/lib/workflow-types"
import { EmptyCanvas } from "./empty-canvas"
import { NodeSidebar } from "./node-sidebar"
import { CanvasNode } from "./canvas-node"
import { FrameNode } from "./frame-node"
import { NodePropertiesPanel, PROPERTIES_PANEL_WIDTH } from "./node-properties-panel"
import useSWR, { mutate } from "swr"
import { RunPanel } from "./run-panel"
import { VersionHistoryPanel } from "./version-history-panel"
import { ShownRunContext } from "./shown-run-context"
import { BuilderToolbar, CanvasControls } from "./builder-toolbar"
import { BuilderCommandPalette } from "./builder-command-palette"
import { NodeContextMenu, PaneContextMenu } from "./builder-context-menu"
import { validateWorkflow } from "@/lib/builder/validate-workflow"
import { activeConnectionId, nodeRunStates } from "@/lib/builder/run-state"
import {
  inFlowOrder,
  workflowNodesToReactFlow,
  workflowConnectionsToEdges,
} from "@/lib/builder/workflow-to-reactflow"
import { ShortcutsDialog } from "./shortcuts-dialog"
import { edgeTypes } from "./edges"
import { WorkflowSwitcher } from "./workflow-switcher"
import type { WorkflowNodeData, WorkflowNodeProps } from "./canvas-node"
import type { FrameNodeData } from "./frame-node"
import { GRID_SIZE } from "./builder-constants"
import { NODE_TYPES } from "./node-types"
import { useBuilderHistory } from "./hooks/use-builder-history"
import { SHORTCUTS, useBuilderShortcuts } from "./hooks/use-builder-shortcuts"
import { useWorkflowRun } from "./hooks/use-workflow-run"
import { useBuilderClipboard } from "./hooks/use-builder-clipboard"
import { useShowWorkflow } from "./hooks/use-show-workflow"
import { useNodeDrafts, type DraftStatus } from "./hooks/use-node-drafts"
import { requestsSettled } from "./safe-fetch"
import { isCondition, useBuilderGraphMutations } from "./hooks/use-builder-graph-mutations"

/** Outside of the component, so the mini map does not draw each node again when the canvas changes. */
const miniMapColor = ({ type }: Node) => `var(--${NODE_TYPES[type as NodeType].colorToken})`
/** A smaller workflow fits on the screen. */
const MINI_MAP_FROM = 12

const workflowHref = (id: string) => `/builder?workflow=${id}`

function BuilderCanvasInner({ workflowId }: { workflowId: string }) {
  const router = useRouter()
  /** A phone has no room for the panels: look and run only. */
  const canEdit = !useIsMobile()
  const { screenToFlowPosition, zoomIn, zoomOut, fitView } = useReactFlow()

  const [showVersionHistory, setShowVersionHistory] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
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

  const prepareRun = useCallback(async () => {
    const isSaved = await flushDrafts()
    await requestsSettled()
    return isSaved
  }, [flushDrafts])
  const problems = workflow ? validateWorkflow(workflow) : []
  const run = useWorkflowRun({
    workflowId,
    prepareRun,
    isBlocked: problems.some(({ isBlocking }) => isBlocking),
  })
  const shownRun = run.isOpen ? run.execution : null
  const runOnCanvas = useMemo(
    () =>
      workflow && shownRun
        ? {
            nodeStates: nodeRunStates(shownRun, workflow.nodes),
            activeConnectionId: activeConnectionId(shownRun, workflow.connections),
          }
        : {},
    [workflow, shownRun],
  )

  const initialNodes = workflow ? workflowNodesToReactFlow(workflow.nodes) : []
  const initialEdges = workflow
    ? workflowConnectionsToEdges(workflow.connections, { nodes: workflow.nodes })
    : []

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  const addedIdsRef = useRef<string[]>([])
  const selectWhenLoaded = useCallback((ids: string[]) => {
    addedIdsRef.current = ids
  }, [])

  const selectedNodeIds = nodes.filter((n) => n.selected).map((n) => n.id)
  const onlySelectedId = selectedNodeIds.length === 1 ? selectedNodeIds[0] : undefined
  const { showNext, showNode, canvasHeight } = useShowWorkflow(
    nodes,
    canEdit && onlySelectedId ? PROPERTIES_PANEL_WIDTH : 0,
  )
  const requestedViewRef = useRef<"opened" | "arranged" | null>("opened")
  const showWhenArranged = useCallback(() => {
    requestedViewRef.current = "arranged"
  }, [])

  const {
    isLayoutTransitioning,
    handleAssignToFrame,
    handleRemoveFromFrame,
    handleFrameLabelChange,
    handleConnect,
    handleBranchLabelChange,
    handleNodesMoved,
    handleNodesNudged,
    nudgedNodes,
    handleAddNode,
    handleAddNext,
    handleStartWithAgent,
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
  // Undo would write the workflow without the text or the move that is not saved yet.
  const isUnsaved = hasDrafts || nudgedNodes.length > 0
  const canUndoNow = canUndo && !isHistoryTransitioning && !isUnsaved
  const canRedoNow = canRedo && !isHistoryTransitioning && !isUnsaved
  const idsOfNudged = useEffectEvent(() => nudgedNodes.map(({ id }) => id))

  const saveVersion = useCallback(async () => {
    if (await flushDrafts()) await handleSaveVersion("Manual save")
  }, [flushDrafts, handleSaveVersion])

  const restoreVersion = async (version: WorkflowVersion, isCurrentSaved: boolean) => {
    const isSafe =
      (await flushDrafts()) &&
      (isCurrentSaved || (await handleSaveVersion(`Before the restore of ${version.name}`)))
    if (isSafe) await handleRestoreVersion(version)
  }

  const selectedEdgeIds = edges.filter((e) => e.selected).map((e) => e.id)
  const savedNode = workflow?.nodes.find((n) => n.id === onlySelectedId)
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
    let flowNodes = workflowNodesToReactFlow(inFlowOrder(workflow.nodes, workflow.connections)).map(
      (n) => ({
        ...n,
        data: {
          ...n.data,
          ...(canEdit && {
            customOnDelete: () => handleDelete([n.id]),
            customOnAddNext: (type: NodeType) => handleAddNext(n.id, type),
            ...(n.type === "frame" && {
              customOnLabelChange: (newLabel: string) => handleFrameLabelChange(n.id, newLabel),
            }),
          }),
        } as WorkflowNodeData & {
          customOnLabelChange?: (l: string) => void
        },
      }),
    )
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
    const addedNode = workflow.nodes.find(({ id }) => addedIds.includes(id))
    if (workflow.nodes.length === 0) {
      // The first node of an empty workflow must stay where the user puts it.
      if (requestedViewRef.current === "opened") requestedViewRef.current = null
    } else if (requestedViewRef.current) {
      showNext(requestedViewRef.current)
      requestedViewRef.current = null
    } else if (addedNode) {
      showNext({ nodeId: addedNode.id })
    }
    const isSelectedIn = (current: { id: string; selected?: boolean }[], id: string) =>
      hasAdded ? addedIds.includes(id) : current.some((c) => c.id === id && c.selected)
    // The arrow keys move these now, so the server has an older place for them.
    const nudgedIds = idsOfNudged()
    setNodes((current) =>
      flowNodes.map((n) => {
        const shown = current.find((c) => c.id === n.id)
        return {
          ...n,
          position: shown && nudgedIds.includes(n.id) ? shown.position : n.position,
          // React Flow hides a node without a size, and a click then goes to the pane behind it.
          measured: shown?.measured,
          selected: isSelectedIn(current, n.id),
        }
      }),
    )
    setEdges((current) =>
      workflowConnectionsToEdges(workflow.connections, { nodes: workflow.nodes }).map((edge) => ({
        ...edge,
        selected: isSelectedIn(current, edge.id),
        data: {
          ...edge.data,
          ...(canEdit && { onDelete: () => handleDelete([], [edge.id]) }),
          ...(canEdit &&
            isCondition(workflow, edge.source) && {
              onLabelChange: (label: string) => handleBranchLabelChange(edge.id, label),
            }),
        },
      })),
    )
  }, [
    workflow,
    canEdit,
    isLayoutTransitioning,
    handleDelete,
    handleAddNext,
    handleFrameLabelChange,
    handleBranchLabelChange,
    showNext,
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

  const handleNodesChange = useCallback(
    (changes: Parameters<typeof onNodesChange>[0]) => {
      onNodesChange(changes)
      // The arrow keys move nodes too, and React Flow has no event for the end of that.
      const moved = changes.flatMap((change) =>
        change.type === "position" && change.position && !change.dragging
          ? [{ id: change.id, position: change.position }]
          : [],
      )
      if (moved.length > 0) handleNodesNudged(moved)
    },
    [onNodesChange, handleNodesNudged],
  )
  const handleNodeDragStop = useCallback(
    (_event: unknown, _node: unknown, dragged: Node[]) => void handleNodesMoved(dragged),
    [handleNodesMoved],
  )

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

  const openCommands = () => setCommandPaletteOpen(true)
  useBuilderShortcuts(canEdit, {
    run: () => void run.run(),
    openCommands,
    saveVersion: () => void saveVersion(),
    undo: () => canUndoNow && handleUndo(),
    redo: () => canRedoNow && handleRedo(),
    copy: handleCopy,
    paste: handlePaste,
    duplicate: handleDuplicate,
    selectAll: handleSelectAll,
    deleteSelected: () => void handleDelete(selectedNodeIds, selectedEdgeIds),
    autoLayout: () => void handleAutoLayout(),
    zoomIn: handleZoomIn,
    zoomOut: handleZoomOut,
    fitView: handleResetView,
    clearSelection: () => handleSelect([]),
    help: () => setShortcutsOpen(true),
  })

  const openCreated = ({ id }: Workflow) => {
    void mutate("/api/workflows")
    router.push(workflowHref(id))
  }

  // The panel of a selected node must not cover the node.
  useEffect(() => {
    if (onlySelectedId) showNode(onlySelectedId)
  }, [onlySelectedId, showNode])

  const currentNodeId = shownRun?.currentNodeId
  useEffect(() => {
    if (currentNodeId) showNode(currentNodeId)
  }, [currentNodeId, canvasHeight, showNode])

  if (workflowError?.status === 404) {
    return (
      <EmptyState
        isPage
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
        isPage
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
        canEdit={canEdit}
        canUndo={canUndoNow}
        canRedo={canRedoNow}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isVersionHistoryOpen={showVersionHistory}
        onToggleVersionHistory={() => setShowVersionHistory(!showVersionHistory)}
        onSaveVersion={saveVersion}
        isRunOpen={run.isOpen}
        isRunning={run.isRunning}
        onRun={run.run}
      >
        <h1 className="flex min-w-0">
          <WorkflowSwitcher
            workflow={workflow}
            onOpen={(id) => router.push(workflowHref(id))}
            onCreated={openCreated}
            onDeleted={() => router.replace("/builder")}
          />
        </h1>
        <DraftStatusText status={draftStatus} onRetry={flushDrafts} />
      </BuilderToolbar>
      {!canEdit && (
        <p className="bg-muted text-muted-foreground shrink-0 border-b px-4 py-2 text-xs">
          Open on a larger screen to edit.
        </p>
      )}

      {/* Clip, not hidden: a panel that slides in must not scroll the canvas, which closes the menus. */}
      <div className="relative flex min-h-0 flex-1 overflow-clip">
        {canEdit && (
          <NodeSidebar onAddNode={handleAddNode}>
            <CanvasControls onAutoLayout={handleAutoLayout} />
          </NodeSidebar>
        )}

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
                void handleAddNode(type, screenToFlowPosition({ x: e.clientX, y: e.clientY }))
              } catch {
                // Ignore invalid JSON from clipboard
              }
            }}
          >
            <ShownRunContext value={runOnCanvas}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                edgeTypes={edgeTypes}
                onNodesChange={handleNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={handleConnect}
                onNodeDragStop={handleNodeDragStop}
                onPaneContextMenu={canEdit ? handlePaneContextMenu : undefined}
                onNodeContextMenu={canEdit ? handleNodeContextMenu : undefined}
                nodesDraggable={canEdit}
                nodesConnectable={canEdit}
                elementsSelectable={canEdit}
                onPaneClick={handleCloseMenu}
                onNodeClick={handleCloseMenu}
                nodeTypes={nodeTypes}
                snapToGrid
                snapGrid={[GRID_SIZE, GRID_SIZE]}
                minZoom={0.25}
                maxZoom={2}
                panOnDrag={[0, 1, 2]}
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
                    nodeColor={miniMapColor}
                  />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-card text-muted-foreground absolute right-4 bottom-4 z-10 hidden text-xs xl:inline-flex"
                  onClick={openCommands}
                >
                  <kbd aria-hidden className="font-mono">
                    {SHORTCUTS.openCommands.keys}
                  </kbd>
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
            </ShownRunContext>
            {workflow.nodes.length === 0 && (
              <EmptyCanvas
                canEdit={canEdit}
                onStartWithAgent={handleStartWithAgent}
                onImported={openCreated}
              />
            )}

            <NodePropertiesPanel
              node={canEdit ? selectedNode : undefined}
              onClose={() => handleSelect([])}
              onChange={(data) => selectedNode && editNode(selectedNode.id, data)}
              onCommit={flushDrafts}
              branches={workflow.connections
                .filter(({ sourceId }) => sourceId === selectedNode?.id)
                .map(({ id, label, targetId }) => ({
                  id,
                  label,
                  targetLabel:
                    workflow.nodes.find((n) => n.id === targetId)?.data.label ?? targetId,
                }))}
              onBranchLabelChange={handleBranchLabelChange}
            />

            <VersionHistoryPanel
              workflow={workflow}
              isOpen={canEdit && showVersionHistory}
              onClose={() => setShowVersionHistory(false)}
              onRestoreVersion={restoreVersion}
            />
          </div>

          {run.isOpen && (
            <RunPanel
              workflowId={workflowId}
              nodes={workflow.nodes}
              message={run.message}
              messageRef={run.messageRef}
              onMessageChange={run.setMessage}
              onRun={run.run}
              onClose={run.close}
              onOpenNode={(nodeId) => handleSelect([nodeId])}
              execution={run.execution}
              isRunning={run.isRunning}
              error={run.error}
              problems={problems}
            />
          )}
        </div>
      </div>

      <BuilderCommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        onRun={run.run}
        onShowShortcuts={() => setShortcutsOpen(true)}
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
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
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
        isPage
        title="Could not create a workflow"
        error={createError}
        onRetry={() => setCreateError(null)}
      />
    )
  }
  if (listError) {
    return (
      <ErrorState
        isPage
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
