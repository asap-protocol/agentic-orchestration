import type { Connection, Position, WorkflowNode } from "./workflow-types"

/** The size of a node on the canvas. A frame has a size of its own. */
export const NODE_SIZE = { width: 220, height: 64 }
/** The size of a new frame. */
export const FRAME_SIZE = { width: 400, height: 300 }

const GAP = { x: 80, y: 56 }
/** From the left side of a node to the left side of the next one. */
export const COLUMN_WIDTH = NODE_SIZE.width + GAP.x
const FRAME_PADDING = 20
const FRAME_HEADER = 48

interface Block {
  id: string
  width: number
  height: number
}

interface Line {
  from: string
  to: string
}

/** Puts each block to the right of the blocks that lead to it. The first block is at 0, 0. */
function arrange(blocks: Block[], lines: Line[]): Map<string, Position> {
  const linked = new Set(lines.flatMap(({ from, to }) => [from, to]))
  const isAlone = ({ id }: Block) => lines.length > 0 && !linked.has(id)

  // Walks from the first blocks. A line that comes back to an open block closes a circle: skip it.
  const targets = new Set(lines.map(({ to }) => to))
  const openBlocks = new Set<string>()
  const seen = new Set<string>()
  const inOrder: string[] = []
  const forward: Line[] = []
  const walk = (id: string) => {
    seen.add(id)
    openBlocks.add(id)
    for (const line of lines.filter(({ from }) => from === id)) {
      if (openBlocks.has(line.to)) continue
      forward.push(line)
      if (!seen.has(line.to)) walk(line.to)
    }
    openBlocks.delete(id)
    inOrder.unshift(id)
  }
  const connected = blocks.filter((block) => !isAlone(block))
  const firstBlocks = connected.filter(({ id }) => !targets.has(id))
  for (const { id } of [...firstBlocks, ...connected]) if (!seen.has(id)) walk(id)

  const levelOf = new Map(inOrder.map((id) => [id, 0]))
  for (const id of inOrder) {
    for (const { to } of forward.filter(({ from }) => from === id)) {
      levelOf.set(to, Math.max(levelOf.get(to)!, levelOf.get(id)! + 1))
    }
  }

  // A line that jumps over a level gets an empty place there, so no block hides it.
  const levels: { block: Block; parents: string[] }[][] = []
  const place = (level: number, block: Block, parents: string[]) =>
    (levels[level] ??= []).push({ block, parents })
  for (const block of connected) {
    const parents = forward.flatMap(({ from, to }) => {
      if (to !== block.id) return []
      let parent = from
      for (let level = levelOf.get(from)! + 1; level < levelOf.get(to)!; level++) {
        const emptyPlace = { ...NODE_SIZE, id: `${from} > ${to}, level ${level}` }
        place(level, emptyPlace, [parent])
        parent = emptyPlace.id
      }
      return [parent]
    })
    place(levelOf.get(block.id)!, block, parents)
  }

  const positions = new Map<string, Position>()
  const middles = new Map<string, number>()
  const average = (numbers: number[]) =>
    numbers.reduce((sum, number) => sum + number, 0) / (numbers.length || 1)
  let x = 0
  let bottom = 0
  for (const entries of levels) {
    const rows = entries
      .map((entry) => ({ ...entry, wanted: average(entry.parents.map((id) => middles.get(id)!)) }))
      .sort((a, b) => a.wanted - b.wanted)
    const height = rows.reduce((sum, { block }) => sum + block.height + GAP.y, -GAP.y)
    let y = average(rows.map(({ wanted }) => wanted)) - height / 2
    for (const { block } of rows) {
      positions.set(block.id, { x, y })
      middles.set(block.id, y + block.height / 2)
      y += block.height + GAP.y
    }
    bottom = Math.max(bottom, y)
    x += Math.max(...rows.map(({ block }) => block.width)) + GAP.x
  }

  // Blocks without a line go in a row below the others.
  x = 0
  for (const { id, width } of blocks.filter(isAlone)) {
    positions.set(id, { x, y: bottom })
    x += width + GAP.x
  }

  const top = Math.min(...blocks.map(({ id }) => positions.get(id)!.y))
  return new Map(
    blocks.map(({ id }) => {
      const position = positions.get(id)!
      return [id, { x: position.x, y: Math.round(position.y - top) }]
    }),
  )
}

/** Arranges the nodes from left to right. The nodes of a frame stay in it, and it grows for them. */
export function applyAutoLayout(nodes: WorkflowNode[], connections: Connection[]): WorkflowNode[] {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const frameOf = (id: string) => byId.get(byId.get(id)?.parentId ?? "")?.id
  const arranged = new Map<string, WorkflowNode>()

  const arrangeInside = (frameId: string | undefined) => {
    const members = nodes.filter(({ id }) => frameOf(id) === frameId)
    if (members.length === 0) return { width: 0, height: 0 }

    const blocks = members.map((node) => {
      if (node.type !== "frame") return { id: node.id, ...NODE_SIZE }
      const content = arrangeInside(node.id)
      const width = Math.max(
        node.style?.width ?? FRAME_SIZE.width,
        content.width + 2 * FRAME_PADDING,
      )
      const height = Math.max(
        node.style?.height ?? FRAME_SIZE.height,
        content.height + FRAME_HEADER + 2 * FRAME_PADDING,
      )
      arranged.set(node.id, {
        ...node,
        style: { ...node.style, width, height },
        data: { ...node.data, width, height },
      })
      return { id: node.id, width, height }
    })

    // A line to a node in an inner frame counts as a line to that frame.
    const memberFor = (id: string | undefined): string | undefined =>
      id === undefined || frameOf(id) === frameId ? id : memberFor(frameOf(id))
    const lines = connections.flatMap(({ sourceId, targetId }) => {
      const from = byId.has(sourceId) && memberFor(sourceId)
      const to = byId.has(targetId) && memberFor(targetId)
      return from && to && from !== to ? [{ from, to }] : []
    })

    const inset = frameId ? { x: FRAME_PADDING, y: FRAME_HEADER + FRAME_PADDING } : { x: 0, y: 0 }
    const positions = arrange(blocks, lines)
    for (const { id } of blocks) {
      const { x, y } = positions.get(id)!
      const node = arranged.get(id) ?? byId.get(id)!
      arranged.set(id, { ...node, position: { x: x + inset.x, y: y + inset.y } })
    }
    const ends = blocks.map(({ id, width, height }) => ({
      right: positions.get(id)!.x + width,
      bottom: positions.get(id)!.y + height,
    }))
    return {
      width: Math.max(...ends.map(({ right }) => right)),
      height: Math.max(...ends.map(({ bottom }) => bottom)),
    }
  }

  arrangeInside(undefined)
  return nodes.map((node) => arranged.get(node.id) ?? node)
}
