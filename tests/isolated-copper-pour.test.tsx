import { expect, test } from "bun:test"
import { Circuit } from "@tscircuit/core"
import { convertCircuitJsonToTscircuit } from "../lib"

test("only emit isolated copper selectors for compatible runtimes", async () => {
  const circuit = new Circuit()
  circuit.add(
    <board width={10} height={10}>
      <copperpour layer="top" connectsTo="net.GND" />
    </board>,
  )
  await circuit.renderUntilSettled()
  const db = circuit.getCircuitJson()
  const convert = (preserveUnassignedPours = false) =>
    convertCircuitJsonToTscircuit(db, {
      componentName: "PourBoard",
      preserveUnassignedPours,
    })
  expect(convert(true)).not.toContain("connectsTo={null}")
  // Model imported artwork without a source net using the rendered pour geometry.
  const pour = db.find((e) => e.type === "pcb_copper_pour")
  if (!pour) throw new Error("Missing rendered pour")
  delete pour.source_net_id
  expect(convert()).toContain("__circuit_json_unassigned_")
  expect(convert(true)).toContain("connectsTo={null}")
  expect(convert(true)).not.toContain("__circuit_json_unassigned_")
})
