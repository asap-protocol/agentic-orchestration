"use client"

import { useCallback, useEffect, useRef } from "react"
import { getViewportForBounds, useReactFlow, useStore, useStoreApi } from "@xyflow/react"

const READABLE_ZOOM = 0.75
const MARGIN = 40

export function useShowWorkflow() {
  const { fitView, getNodes, getNodesBounds, getViewport, isNodeIntersecting, setViewport } =
    useReactFlow()
  const store = useStoreApi()

  /** Shows the whole workflow. When that makes the text too small, shows the Start node first. */
  const showWorkflow = useCallback(
    (options?: { duration: number }) => {
      const nodes = getNodes()
      if (nodes.length === 0) return
      const { width, height } = store.getState()
      const all = getNodesBounds(nodes)
      const start = getNodesBounds([nodes.find(({ type }) => type === "start") ?? nodes[0]])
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
    [getNodes, getNodesBounds, setViewport, store],
  )

  /** Brings a node to the center, with the same zoom, when a part of it is outside the canvas. */
  const showNode = useCallback(
    (nodeId: string) => {
      const { x, y, zoom } = getViewport()
      const { width, height } = store.getState()
      const canvas = {
        x: -x / zoom,
        y: -y / zoom,
        width: width / zoom,
        height: height / zoom,
      }
      if (isNodeIntersecting({ id: nodeId }, canvas, false)) return
      void fitView({ nodes: [{ id: nodeId }], minZoom: zoom, maxZoom: zoom, duration: 240 })
    },
    [fitView, getViewport, isNodeIntersecting, store],
  )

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

  return { showWorkflow, showNode, canvasHeight }
}
