import { expect, test } from "bun:test"
import type {
  CircuitJson,
  PcbBoard,
  PcbComponent,
  PcbSilkscreenGraphic,
  SourceSimpleChip,
} from "circuit-json"
import { convertCircuitJsonToTscircuit } from "lib"
import { localizePcbComponentElements } from "lib/board-converter/localize-pcb-component-elements"

test("board conversion preserves silkscreen graphic bulge arcs on top and bottom components", () => {
  const board: PcbBoard = {
    type: "pcb_board",
    pcb_board_id: "board_1",
    center: { x: 0, y: 0 },
    width: 20,
    height: 20,
    thickness: 1.6,
    material: "fr4",
    num_layers: 2,
  }
  const topSource: SourceSimpleChip = {
    type: "source_component",
    source_component_id: "src_top",
    name: "U1",
    ftype: "simple_chip",
  }
  const topComponent: PcbComponent = {
    type: "pcb_component",
    pcb_component_id: "pcb_top",
    source_component_id: "src_top",
    layer: "top",
    center: { x: 3, y: 4 },
    rotation: 0,
    width: 4,
    height: 4,
    obstructs_within_bounds: true,
  }
  const topGraphic: PcbSilkscreenGraphic = {
    type: "pcb_silkscreen_graphic",
    pcb_silkscreen_graphic_id: "graphic_top",
    pcb_component_id: "pcb_top",
    layer: "top",
    shape: "brep",
    brep_shape: {
      outer_ring: {
        vertices: [
          { x: 1, y: 4, bulge: 1 },
          { x: 5, y: 4, bulge: 1 },
        ],
      },
      inner_rings: [
        {
          vertices: [
            { x: 2, y: 4, bulge: 1 },
            { x: 4, y: 4, bulge: 1 },
          ],
        },
      ],
    },
  }
  const bottomSource: SourceSimpleChip = {
    ...topSource,
    source_component_id: "src_bottom",
    name: "U2",
  }
  const bottomComponent: PcbComponent = {
    ...topComponent,
    pcb_component_id: "pcb_bottom",
    source_component_id: "src_bottom",
    layer: "bottom",
    center: { x: 0, y: 0 },
  }
  const bottomGraphic: PcbSilkscreenGraphic = {
    ...topGraphic,
    pcb_silkscreen_graphic_id: "graphic_bottom",
    pcb_component_id: "pcb_bottom",
    layer: "bottom",
    brep_shape: {
      outer_ring: {
        vertices: [
          { x: 0, y: -2, bulge: 1 },
          { x: 0, y: 2 },
          { x: -1, y: 0 },
        ],
      },
      inner_rings: [],
    },
  }

  const circuitJson: CircuitJson = [
    board,
    topSource,
    topComponent,
    topGraphic,
    bottomSource,
    bottomComponent,
    bottomGraphic,
  ]

  const localizedBottom = localizePcbComponentElements({
    circuitJson,
    pcbComponent: bottomComponent,
  })
  const localizedBottomGraphic = localizedBottom.find(
    (el) => el.type === "pcb_silkscreen_graphic",
  )
  expect(
    localizedBottomGraphic?.type === "pcb_silkscreen_graphic" &&
      localizedBottomGraphic.shape === "brep"
      ? localizedBottomGraphic.brep_shape.outer_ring.vertices[0]?.bulge
      : undefined,
  ).toBe(-1)

  const tsx = convertCircuitJsonToTscircuit(circuitJson, {
    componentName: "SilkscreenBulgeBoard",
  })
  const graphicTags = tsx.match(/<silkscreengraphic [^>]+>/g) ?? []
  expect(graphicTags).toHaveLength(2)
  expect(graphicTags[0]).toContain("pcbX={0} pcbY={0} width={4} height={4}")
  expect(graphicTags[1]).toContain("pcbX={-0.5} pcbY={0} width={3} height={4}")
})
