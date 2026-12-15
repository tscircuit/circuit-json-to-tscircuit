import { expect, test } from "bun:test"
import { convertCircuitJsonToTscircuit } from "lib"

const transpiler = new Bun.Transpiler({ loader: "tsx" })

test("preserves the exported component name when it matches the pin labels binding", () => {
  const tsx = convertCircuitJsonToTscircuit([], {
    componentName: "pinLabels",
    pinLabels: { pin1: "IN" },
  })

  expect(transpiler.transformSync(tsx)).toContain("export const pinLabels")
  expect(tsx).toMatchInlineSnapshot(`
    "import { type ChipProps } from "tscircuit"
    const componentPinLabels = {
      "pin1": "IN"
    } as const
    export const pinLabels = (props: ChipProps<typeof componentPinLabels>) => (
      <chip
        pinLabels={componentPinLabels}
        {...props}
      />
    )"
  `)
})

test("supports the same export name without a pin labels binding", () => {
  const tsx = convertCircuitJsonToTscircuit([], { componentName: "pinLabels" })

  expect(transpiler.transformSync(tsx)).toContain("export const pinLabels")
  expect(tsx).not.toContain("pinLabels={")
})
