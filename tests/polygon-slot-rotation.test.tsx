import { expect, test } from "bun:test"
import { Circuit } from "@tscircuit/core"
import { convertCircuitJsonToTscircuit } from "../lib"

test("polygon slot rotation is local to the containing component", async () => {
  const circuit = new Circuit()
  circuit.add(
    <board width="12mm" height="12mm">
      <chip
        name="X1"
        pcbRotation="90deg"
        footprint={
          <footprint>
            <platedhole
              portHints={["1"]}
              shape="hole_with_polygon_pad"
              holeShape="rotated_pill"
              holeWidth={0.4}
              holeHeight={1.6}
              holeOffsetX={0}
              holeOffsetY={0}
              pcbRotation="35deg"
              padOutline={[
                { x: -2, y: -2 },
                { x: 2, y: -2 },
                { x: 0, y: 2 },
              ]}
            />
          </footprint>
        }
      />
    </board>,
  )
  await circuit.renderUntilSettled()
  const tsx = convertCircuitJsonToTscircuit(circuit.getCircuitJson(), {
    componentName: "SlotBoard",
  })
  expect(tsx).toMatch(/<platedhole[^>]*pcbRotation="35deg"/)
})
