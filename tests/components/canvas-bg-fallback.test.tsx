// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest"
import { render } from "@testing-library/react"
import { CanvasBg } from "@/components/ui/canvas-bg"

vi.mock("@react-three/fiber", () => ({
  Canvas: () => {
    throw new Error("WebGL not supported")
  },
  useThree: () => ({ invalidate: vi.fn() }),
  useFrame: () => {},
}))

describe("CanvasBg without WebGL", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("shows the plain page background", () => {
    const { container } = render(<CanvasBg />)
    expect(container).toBeEmptyDOMElement()
  })
})
