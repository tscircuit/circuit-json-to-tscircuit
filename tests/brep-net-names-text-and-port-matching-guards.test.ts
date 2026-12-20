import { describe, expect, test } from "bun:test"
import { isSchematicTextWithinComponentLabelRange } from "../lib/generate-board-schematic-tsx/get-nearest-schematic-text"
import { matchSymbolPortsByPinIdentity } from "../lib/generate-board-schematic-tsx/match-symbol-ports-by-pin-identity"
import { getBrepCopperPourOutline } from "../lib/get-brep-copper-pour-outline"
import { getRuntimeNetNames } from "../lib/get-runtime-net-names"

describe("isSchematicTextWithinComponentLabelRange", () => {
  test("handles omitted rotation, anchor, and font_size without NaN or throwing", () => {
    const inRange = isSchematicTextWithinComponentLabelRange({
      schematicText: {
        type: "schematic_text",
        schematic_text_id: "st1",
        text: "R1",
        position: { x: 1, y: 1 },
      } as any,
      schematicComponent: {
        type: "schematic_component",
        schematic_component_id: "sc1",
        center: { x: 1.1, y: 1.1 },
        size: { width: 1, height: 1 },
      } as any,
      maximumDistance: 0.5,
    })

    expect(inRange).toBe(true)
  })
})

describe("matchSymbolPortsByPinIdentity", () => {
  test("excludes ambiguous many-to-one matches where two symbol ports match the same schematic port", () => {
    const sharedPort = {
      type: "schematic_port",
      schematic_port_id: "sp1",
      source_port_id: "src1",
      pin_number: 1,
      center: { x: 0, y: 0 },
    } as any
    const uniquePort = {
      type: "schematic_port",
      schematic_port_id: "sp2",
      source_port_id: "src2",
      pin_number: 2,
      center: { x: 2, y: 0 },
    } as any

    const matches = matchSymbolPortsByPinIdentity({
      schematicPorts: [sharedPort, uniquePort],
      sourcePorts: [
        {
          type: "source_port",
          source_port_id: "src1",
          name: "VCC",
          pin_number: 1,
        } as any,
        {
          type: "source_port",
          source_port_id: "src2",
          name: "GND",
          pin_number: 2,
        } as any,
      ],
      symbol: {
        center: { x: 0, y: 0 },
        size: { width: 2, height: 2 },
        primitives: [],
        ports: [
          { x: -1, y: 0, labels: ["1"] },
          { x: -1, y: 1, labels: ["VCC"] },
          { x: 1, y: 0, labels: ["2", "GND"] },
        ],
      } as any,
    })

    expect(matches).toHaveLength(1)
    expect(matches[0]?.schematicPort.schematic_port_id).toBe("sp2")
  })
})

describe("getBrepCopperPourOutline", () => {
  test("returns undefined when outer_ring has fewer than 3 vertices", () => {
    expect(
      getBrepCopperPourOutline({
        outer_ring: { vertices: [] },
        inner_rings: [],
      }),
    ).toBeUndefined()

    expect(
      getBrepCopperPourOutline({
        outer_ring: {
          vertices: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
          ],
        },
        inner_rings: [],
      }),
    ).toBeUndefined()
  })
})

describe("getRuntimeNetNames", () => {
  test("handles source_trace elements with omitted connected_source_net_ids", () => {
    const names = getRuntimeNetNames(
      [
        {
          type: "source_net",
          source_net_id: "net1",
          name: "VCC_3V3",
        } as any,
        {
          type: "source_trace",
          source_trace_id: "trace1",
          connected_source_port_ids: [],
        } as any,
      ],
      new Set(["net1"]),
    )

    expect(names.get("net1")).toBe("VCC_3V3")
  })
})
