"use client"

import { useCallback } from "react"
import { getViewportForBounds, useReactFlow, useStoreApi } from "@xyflow/react"

const READABLE_ZOOM = 0.75
const MARGIN = 40

/** Shows the whole workflow. When that makes the text too small, shows the Start node first. */
export function useShowWorkflow() {
  const { getNodes, getNodesBounds, setViewport } = useReactFlow()
  const store = useStoreApi()

  return useCallback(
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
}
