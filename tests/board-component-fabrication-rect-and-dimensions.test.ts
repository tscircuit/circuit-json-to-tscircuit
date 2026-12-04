import { expect, test } from "bun:test"
import type {
  CircuitJson,
  PcbFabricationNoteDimension,
  PcbFabricationNoteRect,
  PcbNoteDimension,
} from "circuit-json"
import { convertCircuitJsonToTscircuit } from "lib"
import { runTscircuitCode } from "tscircuit"

test("localizes component pcb_fabrication_note_rect and dimension annotations during board conversion", async () => {
  const sourceCircuitJson: CircuitJson = [
    {
      type: "pcb_board",
      pcb_board_id: "pcb_board_1",
      center: { x: 0, y: 0 },
      width: 40,
      height: 40,
      thickness: 1.6,
      material: "fr4",
      num_layers: 2,
    },
    {
      type: "source_component",
      source_component_id: "source_component_1",
      ftype: "simple_chip",
      name: "U1",
    },
    {
      type: "pcb_component",
      pcb_component_id: "pcb_component_1",
      source_component_id: "source_component_1",
      center: { x: 10, y: 12 },
      width: 6,
      height: 4,
      layer: "top",
      rotation: 90,
      obstructs_within_bounds: false,
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pcb_smtpad_1",
      pcb_component_id: "pcb_component_1",
      x: 10,
      y: 12,
      width: 1,
      height: 1,
      shape: "rect",
      layer: "top",
    },
    {
      type: "pcb_fabrication_note_rect",
      pcb_fabrication_note_rect_id: "fab_rect_1",
      pcb_component_id: "pcb_component_1",
      center: { x: 11, y: 14 },
      width: 2,
      height: 1,
      stroke_width: 0.1,
      layer: "top",
    },
    {
      type: "pcb_fabrication_note_dimension",
      pcb_fabrication_note_dimension_id: "fab_dim_1",
      pcb_component_id: "pcb_component_1",
      from: { x: 8, y: 12 },
      to: { x: 12, y: 12 },
      text: "4mm",
      font: "tscircuit2024",
      font_size: 1,
      arrow_size: 0.5,
      offset_distance: 1.5,
      offset_direction: { x: 0, y: 1 },
      layer: "top",
    },
    {
      type: "pcb_note_dimension",
      pcb_note_dimension_id: "note_dim_1",
      pcb_component_id: "pcb_component_1",
      from: { x: 10, y: 10 },
      to: { x: 10, y: 14 },
      text: "4mm",
      font: "tscircuit2024",
      font_size: 1,
      arrow_size: 0.5,
      offset_distance: 2,
      offset_direction: { x: 1, y: 0 },
      layer: "top",
    },
  ]

  const generatedTsx = convertCircuitJsonToTscircuit(sourceCircuitJson, {
    componentName: "LocalizedAnnotations",
  })
  const renderedCircuitJson = (await runTscircuitCode(
    generatedTsx,
  )) as CircuitJson

  const fabRect = renderedCircuitJson.find(
    (el): el is PcbFabricationNoteRect =>
      el.type === "pcb_fabrication_note_rect",
  )
  expect(fabRect).toBeDefined()
  expect(fabRect!.center.x).toBeCloseTo(11, 5)
  expect(fabRect!.center.y).toBeCloseTo(14, 5)

  const fabDim = renderedCircuitJson.find(
    (el): el is PcbFabricationNoteDimension =>
      el.type === "pcb_fabrication_note_dimension",
  )
  expect(fabDim).toBeDefined()
  expect(fabDim!.from.x).toBeCloseTo(8, 5)
  expect(fabDim!.from.y).toBeCloseTo(12, 5)
  expect(fabDim!.to.x).toBeCloseTo(12, 5)
  expect(fabDim!.to.y).toBeCloseTo(12, 5)
  expect(fabDim!.offset_direction?.x).toBeCloseTo(0, 5)
  expect(fabDim!.offset_direction?.y).toBeCloseTo(1, 5)

  const noteDim = renderedCircuitJson.find(
    (el): el is PcbNoteDimension => el.type === "pcb_note_dimension",
  )
  expect(noteDim).toBeDefined()
  expect(noteDim!.from.x).toBeCloseTo(10, 5)
  expect(noteDim!.from.y).toBeCloseTo(10, 5)
  expect(noteDim!.to.x).toBeCloseTo(10, 5)
  expect(noteDim!.to.y).toBeCloseTo(14, 5)
  expect(noteDim!.offset_direction?.x).toBeCloseTo(1, 5)
  expect(noteDim!.offset_direction?.y).toBeCloseTo(0, 5)
})
