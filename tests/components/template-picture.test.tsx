// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { TemplatePicture } from "@/components/template-picture"
import { workflowTemplates } from "@/lib/workflow-templates"

it.each(workflowTemplates)("draws each step and each line of $name", (template) => {
  const { container } = render(<TemplatePicture template={template} />)
  expect(container.querySelectorAll("g")).toHaveLength(template.nodes.length)
  expect(container.querySelectorAll("path")).toHaveLength(template.connections.length)
  expect(container.innerHTML).not.toMatch(/NaN|undefined/)
  expect(screen.getByRole("img")).toHaveAccessibleName(
    `Steps: ${template.nodes.map(({ data }) => data.label).join(", ")}`,
  )
})
