import { expect, test } from "bun:test"
import type { CircuitJson } from "circuit-json"
import { convertCircuitJsonToTscircuit } from "lib"
import { runTscircuitCode } from "tscircuit"

const sourceTscircuit = `
const NestedChip = (props) => (
  <chip
    footprint={<footprint>
      <smtpad
        portHints={["1"]}
        width="1mm"
        height="1mm"
        shape="rect"
        layer="top"
      />
    </footprint>}
    {...props}
  />
)

export default () => (
  <board width="16mm" height="8mm">
    <group name="A" subcircuit>
      <NestedChip name="U1" pcbX="-4mm" />
      <trace from=".U1 > .pin1" to="net.GND" />
    </group>
    <group name="B" subcircuit>
      <NestedChip name="U1" pcbX="4mm" />
      <trace from=".U1 > .pin1" to="net.GND" />
    </group>
  </board>
)
`

test("board conversion disambiguates repeated component names from subcircuits", async () => {
  const sourceCircuitJson = (await runTscircuitCode(
    sourceTscircuit,
  )) as CircuitJson
  const generatedTscircuit = convertCircuitJsonToTscircuit(sourceCircuitJson, {
    componentName: "ConvertedBoard",
  })

  expect(generatedTscircuit).toContain('<chip name="U1"')
  expect(generatedTscircuit).toContain('<chip name="U1_2"')
  expect(generatedTscircuit).toContain(".U1 > .imported_pcb_port_1")
  expect(generatedTscircuit).toContain(".U1_2 > .imported_pcb_port_2")

  const renderedCircuitJson = (await runTscircuitCode(
    generatedTscircuit,
  )) as CircuitJson
  const renderedErrors = renderedCircuitJson.filter((element) =>
    element.type.endsWith("_error"),
  )

  expect(renderedErrors).toEqual([])
  expect(
    renderedCircuitJson.filter((element) => element.type === "pcb_component"),
  ).toHaveLength(2)
})

test("empty component names get a unique fallback on the rendered board", async () => {
  const source = await runTscircuitCode(`
    export default () => (
      <board width="12mm" height="8mm">
        <chip name="imported_component_2" footprint="0402" pcbX="-3mm" />
        <chip name="" footprint="0402" pcbX="3mm" />
      </board>
    )
  `)
  const tsx = convertCircuitJsonToTscircuit(source as CircuitJson, {
    componentName: "ImportedBoard",
  })
  const rendered = (await runTscircuitCode(tsx)) as CircuitJson
  expect(
    rendered
      .filter((element) => element.type === "source_component")
      .map((element) => element.name),
  ).toEqual(["imported_component_2", "imported_component_2_2"])
})
