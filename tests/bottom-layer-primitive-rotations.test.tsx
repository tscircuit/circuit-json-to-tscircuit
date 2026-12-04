import { expect, test } from "bun:test"
import { runTscircuitCode } from "tscircuit"
import { convertCircuitJsonToTscircuit } from "../lib"

const normalizeDegrees = (deg: number) => ((deg % 360) + 360) % 360

const angleDiffMod360 = (a: number, b: number) => {
  const diff = Math.abs(normalizeDegrees(a) - normalizeDegrees(b))
  return Math.min(diff, 360 - diff)
}

test("preserves rotated primitive orientations on bottom-layer components through TSX roundtrip", async () => {
  const original = await runTscircuitCode(`
    export default () => (
      <board width="40mm" height="30mm">
        <chip
          name="U_BOT0"
          pcbX={-10}
          pcbY={0}
          pcbRotation="0deg"
          layer="bottom"
          footprint={
            <footprint>
              <smtpad
                portHints={["1"]}
                pcbX={0}
                pcbY={0}
                width={2}
                height={1}
                shape="rotated_rect"
                ccwRotation={30}
              />
              <smtpad
                portHints={["2"]}
                pcbX={4}
                pcbY={0}
                width={2}
                height={1}
                radius={0.5}
                shape="pill"
                pcbRotation="30deg"
              />
              <hole
                pcbX={-4}
                pcbY={0}
                shape="pill"
                width={2}
                height={1}
                pcbRotation="30deg"
              />
              <silkscreenrect
                pcbX={0}
                pcbY={4}
                width={2}
                height={1}
                pcbRotation="30deg"
              />
              <courtyardrect
                pcbX={0}
                pcbY={-4}
                width={2}
                height={1}
                pcbRotation="30deg"
              />
              <platedhole
                portHints={["3"]}
                pcbX={4}
                pcbY={4}
                shape="pill"
                holeWidth={1}
                holeHeight={2}
                outerWidth={2}
                outerHeight={3}
                pcbRotation="30deg"
              />
              <platedhole
                portHints={["4"]}
                pcbX={4}
                pcbY={-4}
                shape="circular_hole_with_rect_pad"
                holeDiameter={1}
                rectPadWidth={2}
                rectPadHeight={3}
                pcbRotation="30deg"
              />
            </footprint>
          }
        />
        <chip
          name="U_BOT90"
          pcbX={10}
          pcbY={0}
          pcbRotation="90deg"
          layer="bottom"
          footprint={
            <footprint>
              <smtpad
                portHints={["1"]}
                pcbX={0}
                pcbY={0}
                width={2}
                height={1}
                shape="rotated_rect"
                ccwRotation={30}
              />
              <smtpad
                portHints={["2"]}
                pcbX={4}
                pcbY={0}
                width={2}
                height={1}
                radius={0.5}
                shape="pill"
                pcbRotation="30deg"
              />
              <hole
                pcbX={-4}
                pcbY={0}
                shape="pill"
                width={2}
                height={1}
                pcbRotation="30deg"
              />
              <silkscreenrect
                pcbX={0}
                pcbY={4}
                width={2}
                height={1}
                pcbRotation="30deg"
              />
              <courtyardrect
                pcbX={0}
                pcbY={-4}
                width={2}
                height={1}
                pcbRotation="30deg"
              />
              <platedhole
                portHints={["3"]}
                pcbX={4}
                pcbY={4}
                shape="pill"
                holeWidth={1}
                holeHeight={2}
                outerWidth={2}
                outerHeight={3}
                pcbRotation="30deg"
              />
              <platedhole
                portHints={["4"]}
                pcbX={4}
                pcbY={-4}
                shape="circular_hole_with_rect_pad"
                holeDiameter={1}
                rectPadWidth={2}
                rectPadHeight={3}
                pcbRotation="30deg"
              />
            </footprint>
          }
        />
      </board>
    )
  `)

  const tsx = convertCircuitJsonToTscircuit(original, {
    componentName: "BottomRotatedBoard",
  })
  const roundtripped = await runTscircuitCode(tsx)

  const extractRotations = (cj: typeof original) =>
    cj
      .filter(
        (e) =>
          e.type === "pcb_smtpad" ||
          e.type === "pcb_hole" ||
          e.type === "pcb_silkscreen_rect" ||
          e.type === "pcb_courtyard_rect" ||
          e.type === "pcb_plated_hole",
      )
      .map((e: any) => ({
        type: e.type,
        shape: e.shape ?? e.hole_shape ?? "",
        x: Math.round((e.x ?? e.center?.x ?? 0) * 100) / 100,
        y: Math.round((e.y ?? e.center?.y ?? 0) * 100) / 100,
        rot: e.ccw_rotation ?? e.rect_ccw_rotation ?? e.hole_ccw_rotation ?? 0,
      }))
      .sort(
        (a, b) =>
          a.type.localeCompare(b.type) ||
          a.shape.localeCompare(b.shape) ||
          a.x - b.x ||
          a.y - b.y,
      )

  const origList = extractRotations(original)
  const rtList = extractRotations(roundtripped)
  expect(rtList).toHaveLength(origList.length)

  for (let i = 0; i < origList.length; i++) {
    const o = origList[i]!
    const r = rtList[i]!
    expect(r.type).toBe(o.type)
    expect(r.shape).toBe(o.shape)
    expect(angleDiffMod360(r.rot, o.rot)).toBeLessThan(1e-6)
  }
})
