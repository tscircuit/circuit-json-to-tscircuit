import { expect, test } from "bun:test"
import { Circuit } from "@tscircuit/core"
import { convertCircuitJsonToTscircuit } from "../lib"

test("multiline copper text survives TSX indentation and quoting", async () => {
  const text = 'A "B" & C\n  Rev. 2'
  const circuit = new Circuit()
  circuit.add(
    <board width={20} height={10}>
      <coppertext text={text} fontSize={1} />
    </board>,
  )
  await circuit.renderUntilSettled()
  const tsx = convertCircuitJsonToTscircuit(circuit.getCircuitJson(), {
    componentName: "LabelBoard",
  })
  expect(tsx).toContain(`text={${JSON.stringify(text)}}`)
})
