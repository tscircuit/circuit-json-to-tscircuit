import { expect, test } from "bun:test"
import type { AnyCircuitElement, PcbCutout } from "circuit-json"
import { convertCircuitJsonToTscircuit } from "lib/index"
import { runTscircuitCode } from "tscircuit"

test("rotated rect pcb_cutout preserves geometry through TSX round-trip without invalid mm rotation", async () => {
  const circuitJson: AnyCircuitElement[] = [
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_rot45",
      shape: "rect",
      center: { x: 2, y: 1 },
      width: 6,
      height: 2,
      rotation: 45,
    },
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_rot90",
      shape: "rect",
      center: { x: -6, y: 0 },
      width: 4,
      height: 2,
      rotation: 90,
    },
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_rot_neg90",
      shape: "rect",
      center: { x: -6, y: 8 },
      width: 5,
      height: 1.5,
      rotation: -90,
    },
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_rot0",
      shape: "rect",
      center: { x: 8, y: -4 },
      width: 3,
      height: 1.5,
      rotation: 0,
    },
  ]

  const tsx = convertCircuitJsonToTscircuit(circuitJson, {
    componentName: "RotatedCutoutsChip",
  })

  // Must never serialize rotation angles as millimeter strings
  expect(tsx).not.toContain('pcbRotation="45mm"')
  expect(tsx).not.toContain('pcbRotation="90mm"')
  expect(tsx).not.toContain('pcbRotation="-90mm"')
  expect(tsx).not.toContain('pcbRotation="0mm"')

  const rendered = (await runTscircuitCode(tsx)) as AnyCircuitElement[]

  const cutouts = rendered.filter(
    (el): el is PcbCutout => el.type === "pcb_cutout",
  )
  expect(cutouts).toHaveLength(4)

  // 45° rotated rect must preserve its diagonal extent (~5.657mm x 5.657mm),
  // not collapse to an unrotated 6mm x 2mm rect.
  const rot45 = cutouts.find((c) => c.shape === "polygon")
  expect(rot45).toBeDefined()
  if (rot45 && rot45.shape === "polygon") {
    expect(rot45.points).toHaveLength(4)
    const xs = rot45.points.map((p) => p.x)
    const ys = rot45.points.map((p) => p.y)
    const spanX = Math.max(...xs) - Math.min(...xs)
    const spanY = Math.max(...ys) - Math.min(...ys)
    const expectedSpan = (6 + 2) * Math.SQRT1_2
    expect(spanX).toBeCloseTo(expectedSpan, 3)
    expect(spanY).toBeCloseTo(expectedSpan, 3)
    const avgX = xs.reduce((a, b) => a + b, 0) / 4
    const avgY = ys.reduce((a, b) => a + b, 0) / 4
    expect(avgX).toBeCloseTo(2, 3)
    expect(avgY).toBeCloseTo(1, 3)
  }

  // 90° rotated 4x2 rect becomes axis-aligned 2x4 rect
  const rot90 = cutouts.find(
    (c) =>
      c.shape === "rect" &&
      Math.abs(c.center.x - -6) < 0.01 &&
      Math.abs(c.center.y) < 0.01,
  )
  expect(rot90).toBeDefined()
  if (rot90 && rot90.shape === "rect") {
    expect(rot90.width).toBeCloseTo(2, 3)
    expect(rot90.height).toBeCloseTo(4, 3)
  }

  // -90° rotated 5x1.5 rect becomes axis-aligned 1.5x5 rect
  const rotNeg90 = cutouts.find(
    (c) =>
      c.shape === "rect" &&
      Math.abs(c.center.x - -6) < 0.01 &&
      Math.abs(c.center.y - 8) < 0.01,
  )
  expect(rotNeg90).toBeDefined()
  if (rotNeg90 && rotNeg90.shape === "rect") {
    expect(rotNeg90.width).toBeCloseTo(1.5, 3)
    expect(rotNeg90.height).toBeCloseTo(5, 3)
  }

  // 0° rect stays 3x1.5 rect
  const rot0 = cutouts.find(
    (c) => c.shape === "rect" && Math.abs(c.center.x - 8) < 0.01,
  )
  expect(rot0).toBeDefined()
  if (rot0 && rot0.shape === "rect") {
    expect(rot0.width).toBeCloseTo(3, 3)
    expect(rot0.height).toBeCloseTo(1.5, 3)
  }
}, 15000)
