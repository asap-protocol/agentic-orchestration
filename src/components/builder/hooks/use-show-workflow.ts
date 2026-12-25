"use client"

import { useCallback, useEffect, useRef } from "react"
import { getViewportForBounds, useReactFlow, useStore, useStoreApi, type Node } from "@xyflow/react"
import { focusNode } from "../focus-node"

const READABLE_ZOOM = 0.75
const MARGIN = 40

const moveSlowly = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? undefined : { duration: 240 }

/** What to show when the canvas has the next nodes. */
type NextView = "opened" | "arranged" | { nodeId: string }

/**
 * Moves the canvas, so that the user sees what matters now.
 *
 * `nodes` are the nodes of the canvas, which has them a little later than the workflow.
 * `coveredWidth` is the part on the right that lies under a panel.
 */
export function useShowWorkflow(nodes: Node[], coveredWidth: number) {
  const { getNode, getNodes, getNodesBounds, getViewport, setViewport } = useReactFlow()
  const store = useStoreApi()

  /** Shows the whole workflow. When that makes the text too small, shows the Start node first. */
  const showWorkflow = useCallback(
    (options?: { duration: number }) => {
      const allNodes = getNodes()
      const { height, width: fullWidth } = store.getState()
      const width = fullWidth - coveredWidth
      const all = getNodesBounds(allNodes)
      const start = getNodesBounds([allNodes.find(({ type }) => type === "start") ?? allNodes[0]])
      const { x, y, zoom } = getViewportForBounds(all, width, height, READABLE_ZOOM, 1, 0.1)
      void setViewport(
        {
          x: all.width * zoom > width ? MARGIN - start.x * zoom : x,
          y: all.height * zoom > height ? height / 2 - (start.y + start.height / 2) * zoom : y,
          zoom,
        },
        options,
      )
    },
    [getNodes, getNodesBounds, setViewport, store, coveredWidth],
  )

  /** Moves the canvas only as much as needed to see the whole node. */
  const showNode = useCallback(
    (nodeId: string) => {
      if (!getNode(nodeId)?.measured?.width) return
      const { x, y, zoom } = getViewport()
      const { width, height } = store.getState()
      const node = getNodesBounds([nodeId])
      const moveInto = (start: number, size: number, available: number) => {
        const end = start + size
        if (start >= 0 && end <= available) return 0
        return end > available ? Math.max(available - MARGIN - end, MARGIN - start) : MARGIN - start
      }
      const moveX = moveInto(node.x * zoom + x, node.width * zoom, width - coveredWidth)
      const moveY = moveInto(node.y * zoom + y, node.height * zoom, height)
      if (moveX || moveY) void setViewport({ x: x + moveX, y: y + moveY, zoom }, moveSlowly())
    },
    [getNode, getNodesBounds, getViewport, setViewport, store, coveredWidth],
  )

  const nextRef = useRef<{ view: NextView; focusedNodeId?: string } | null>(null)
  const showNext = useCallback((view: NextView, focusedNodeId?: string) => {
    nextRef.current = { view, focusedNodeId }
  }, [])
  useEffect(() => {
    // React Flow needs a moment to measure a new node.
    if (!nextRef.current || !nodes.length || nodes.some(({ measured }) => !measured?.width)) return
    const { view, focusedNodeId } = nextRef.current
    nextRef.current = null
    if (typeof view === "object") showNode(view.nodeId)
    else showWorkflow(view === "arranged" ? moveSlowly() : undefined)
    if (focusedNodeId) focusNode(focusedNodeId)
  }, [nodes, showNode, showWorkflow])

  // The run panel takes a part of the height. What is in the middle stays in the middle.
  const canvasHeight = useStore(({ height }) => height)
  const lastHeightRef = useRef(canvasHeight)
  useEffect(() => {
    const change = canvasHeight - lastHeightRef.current
    if (lastHeightRef.current > 0 && change !== 0) {
      const { x, y, zoom } = getViewport()
      void setViewport({ x, y: y + change / 2, zoom })
    }
    lastHeightRef.current = canvasHeight
  }, [canvasHeight, getViewport, setViewport])

  return { showNext, showNode, canvasHeight }
}
