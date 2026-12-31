import { expect, test } from "bun:test"
import { convertCircuitJsonToTscircuit } from "lib"
import { runTscircuitCode } from "tscircuit"

test('preserves layer="bottom" on pcb_note_* elements through TSX roundtrip', async () => {
  const circuitJson: any = [
    {
      type: "source_component",
      source_component_id: "generic_0",
      supplier_part_numbers: {},
    },
    {
      type: "schematic_component",
      schematic_component_id: "schematic_generic_component_0",
      source_component_id: "generic_0",
      center: { x: 0, y: 0 },
      rotation: 0,
      size: { width: 0, height: 0 },
    },
    {
      type: "pcb_component",
      source_component_id: "generic_0",
      pcb_component_id: "pcb_generic_component_0",
      layer: "top",
      center: { x: 0, y: 0 },
      rotation: 0,
      width: 4,
      height: 4,
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "pcb_note_text_bottom",
      pcb_component_id: "pcb_generic_component_0",
      anchor_position: { x: 1, y: 2 },
      anchor_alignment: "center",
      font: "tscircuit2024",
      font_size: 1.2,
      text: "BOTTOM_NOTE",
      layer: "bottom",
    },
    {
      type: "pcb_note_rect",
      pcb_note_rect_id: "pcb_note_rect_bottom",
      pcb_component_id: "pcb_generic_component_0",
      center: { x: 0, y: 0 },
      width: 3,
      height: 1.5,
      stroke_width: 0.2,
      layer: "bottom",
    },
    {
      type: "pcb_note_path",
      pcb_note_path_id: "pcb_note_path_bottom",
      pcb_component_id: "pcb_generic_component_0",
      route: [
        { x: -1, y: -1 },
        { x: 1, y: 1 },
      ],
      stroke_width: 0.15,
      layer: "bottom",
    },
    {
      type: "pcb_note_line",
      pcb_note_line_id: "pcb_note_line_bottom",
      pcb_component_id: "pcb_generic_component_0",
      x1: -0.5,
      y1: -0.5,
      x2: 0.5,
      y2: 0.5,
      stroke_width: 0.1,
      layer: "bottom",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "pcb_note_text_top",
      pcb_component_id: "pcb_generic_component_0",
      anchor_position: { x: -1, y: -2 },
      anchor_alignment: "center",
      font: "tscircuit2024",
      font_size: 1,
      text: "TOP_NOTE",
      layer: "top",
    },
  ]

  const tsx = convertCircuitJsonToTscircuit(circuitJson, {
    componentName: "BottomNotesChip",
  })

  expect(tsx).toContain('text="BOTTOM_NOTE" layer="bottom"')
  expect(tsx).toContain(
    '<pcbnoterect pcbX={0} pcbY={0} width={3} height={1.5} strokeWidth={0.2} layer="bottom" />',
  )
  expect(tsx).toContain(
    '<pcbnotepath route={[{"x":-1,"y":-1},{"x":1,"y":1}]} strokeWidth={0.15} layer="bottom" />',
  )
  expect(tsx).toContain(
    '<pcbnoteline x1={-0.5} y1={-0.5} x2={0.5} y2={0.5} strokeWidth={0.1} layer="bottom" />',
  )
  expect(tsx).toContain('text="TOP_NOTE" />')

  const rendered = (await runTscircuitCode(`
${tsx}

export default () => (
  <board width="20mm" height="20mm">
    <BottomNotesChip name="U1" />
  </board>
)
  `)) as any[]

  const bottomText = rendered.find(
    (e) => e.type === "pcb_note_text" && e.text === "BOTTOM_NOTE",
  )
  const topText = rendered.find(
    (e) => e.type === "pcb_note_text" && e.text === "TOP_NOTE",
  )
  const noteRect = rendered.find((e) => e.type === "pcb_note_rect")
  const notePath = rendered.find((e) => e.type === "pcb_note_path")
  const noteLine = rendered.find((e) => e.type === "pcb_note_line")

  expect(bottomText?.layer).toBe("bottom")
  expect(topText?.layer).toBe("top")
  expect(noteRect?.layer).toBe("bottom")
  expect(notePath?.layer).toBe("bottom")
  expect(noteLine?.layer).toBe("bottom")
}, 15000)
