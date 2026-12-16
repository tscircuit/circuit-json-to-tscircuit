import { expect, test } from "bun:test"
import type { CircuitJson } from "circuit-json"
import { convertCircuitJsonToTscircuit } from "lib"
import { runTscircuitCode } from "tscircuit"

test("routed copper uses the net selector instead of IDs from the original board", async () => {
  const source = await runTscircuitCode(`
    export default () => (
      <board width="16mm" height="8mm">
        <resistor name="R1" resistance="10k" footprint="0402" pcbX="-4mm" />
        <resistor name="R2" resistance="10k" footprint="0402" pcbX="4mm" />
        <trace path={[".R1 > .pin2", ".R2 > .pin1", "net.DATA"]} />
      </board>
    )
  `)
  const tsx = convertCircuitJsonToTscircuit(source as CircuitJson, {
    preserveTraceNets: true,
    componentName: "RoutedBoard",
  })
  expect(tsx).toContain('<pcbtrace connectsTo={"net.DATA"}')
  expect(tsx).not.toContain("start_pcb_port_id")
  expect(tsx).not.toContain("end_pcb_port_id")
}, 15000)
