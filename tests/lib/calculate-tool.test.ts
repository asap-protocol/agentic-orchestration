import { expect, it } from "vitest"
import { calculateTool } from "@/lib/calculate-tool"

const calculate = (expression: string) => calculateTool.execute!({ expression }, {} as never)

it.each([
  ["2 + 3 * 4", 14],
  ["(2 + 3) * 4", 20],
  ["-2^2", -4],
  ["(-2)^2", 4],
  ["2^-1", 0.5],
  ["2^3^2", 512],
  ["--3", 3],
  ["10 % 4 - -1", 3],
])("calculates %s", async (expression, result) => {
  expect(await calculate(expression)).toEqual({ expression, result })
})

it.each(["1 / 0", "0^-1", "9^9^9^9", "(-8)^0.5", "2 +", "(1", "alert(1)"])(
  "answers with an error to %s",
  async (expression) => {
    expect(await calculate(expression)).toEqual({
      expression,
      error: "Could not evaluate expression",
    })
  },
)
